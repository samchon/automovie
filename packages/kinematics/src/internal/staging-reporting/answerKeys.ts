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
import { nameCoordinate } from "../motion-measuring/nameCoordinate";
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
 * end of its statement is not asked either. When two keys name the same coordinates
 * at one second, only the last value and its own rate count, as in askKeys and curveOfKeys.
 * Unreached moments have no common second and keep their separate findings.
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
  const last = new Map<string, number>();
  const entries = keys.flatMap(({ values }) => {
    const moment = walk.moment();
    const second = seconds[moment]!;
    return values.map((key) => {
      const use: IAutoMovieResolvedCoordinateUse = walk.coordinate();
      return { key, use, moment, second };
    });
  });
  // A keys statement names just one body. Read by coordinate numbers,
  // so two spellings of a single axis denote the same wish.
  const replaced = new Set<number>();
  entries.forEach(({ use, second }, index) => {
    if (second === Infinity) return;
    const id = `${second}/${use.coordinates.join()}`;
    const before = last.get(id);
    if (before !== undefined) replaced.add(before);
    last.set(id, index);
  });
  const answers: IAutoMovieStagingAnswer[] = [];
  for (const [index, { key, use, moment, second }] of entries.entries()) {
    if (replaced.has(index) || (second > time.whole.end &&
      second < Infinity))
      continue;
    const rig = staging.bodies[use.body]!.rig;
    const part = use.coordinates.length === 1
      ? nameCoordinate(rig, use.coordinates[0]!)
      : key.of;
    if (!(second >= motion.interval.start && second <= motion.interval.end)) {
      answers.push(
        untestedAnswer(motion.interval, part, nameMoment(staging, moment)),
      );
      continue;
    }
    const interval = { start: second, end: second };
    const bound = boundNumber(key.value);
    const near = coordinateTolerance(rig, use.coordinates[0]!, {
      ...staging.staging.tolerance,
      ...tolerance,
    });
    answers.push(...askMeasures(
      context, part,
      [{ reader: { type: "coordinate", use }, bounds: { least: bound, most: bound }, tolerance: near > 0 ? near : null }],
      interval, momentSide(motion, [use.body], second),
    ));
    // A key has tolerances in metres and degrees only. Neither bounds
    // a rate per second. An omitted rate asks for no separate reading.
    if (key.rate !== undefined)
      answers.push(untestedAnswer(interval, `${part}.rate`, "tolerance of the coordinate rate"));
  }
  return answers;
}
