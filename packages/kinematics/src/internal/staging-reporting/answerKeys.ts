import type {
  AutoMovieResolvedNumbers,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingKeys,
} from "@automovie/interface";

import { coordinateTolerance } from "../least-work/coordinateTolerance";
import { StatementWalk } from "../motion-measuring/StatementWalk";
import { boundNumber } from "../motion-measuring/boundNumber";
import type { IReportBasis } from "./IReportBasis";
import { askMeasures } from "./askMeasures";
import { askedTime } from "./askedTime";
import { momentSide } from "./momentSide";
import { nameMoment } from "./nameMoment";
import { untestedAnswer } from "./untestedAnswer";

/**
 * Tell how far each value of each key was reached at its moment.
 *
 * Between two keys nothing is asked, because keys promise values at moments. A key behind the
 * end of its statement is not asked either.
 */
export function answerKeys(
  { context }: IReportBasis,
  number: number,
): readonly IAutoMovieStagingAnswer[] {
  const { motion, schedule: { seconds }, staging } = context;
  const resolved: IAutoMovieResolvedStatement = staging.statements[number]!;
  const { keys, tolerance } = resolved.statement as AutoMovieResolvedNumbers<IAutoMovieStagingKeys>;
  const time = askedTime(context, resolved);
  if (typeof time === "string")
    return [untestedAnswer(motion.interval, null, time)];
  const walk: StatementWalk = new StatementWalk(resolved);
  const answers: IAutoMovieStagingAnswer[] = [];
  for (const { values } of keys) {
    const moment: number = walk.moment();
    const second: number = seconds[moment]!;
    for (const { of, axis, value } of values) {
      const use: IAutoMovieResolvedCoordinateUse = walk.coordinate();
      const part: string = axis === undefined ? of : `${of}.${axis}`;
      if (second > time.whole.end && second < Infinity) continue;
      if (!(second >= motion.interval.start && second <= motion.interval.end)) {
        answers.push(
          untestedAnswer(motion.interval, part, nameMoment(staging, moment)),
        );
        continue;
      }
      const bound = boundNumber(value);
      const near: number = coordinateTolerance(
        staging.bodies[use.body]!.rig,
        use.coordinates[0]!,
        { ...staging.staging.tolerance, ...tolerance },
      );
      answers.push(...askMeasures(
        context, part,
        [{ reader: { type: "coordinate", use }, bounds: { least: bound, most: bound }, tolerance: near > 0 ? near : null }],
        { start: second, end: second }, momentSide(motion, [use.body], second),
      ));
    }
  }
  return answers;
}
