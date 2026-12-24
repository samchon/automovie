import type {
  AutoMovieCompilerSide,
  AutoMovieResolvedNumbers,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAimFrame,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingGoal,
  IAutoMovieVector3,
} from "@automovie/interface";

import { boundNumber } from "../motion-measuring/boundNumber";
import { frameParts } from "../motion-measuring/frameParts";
import { resolveMeasures } from "../motion-measuring/resolveMeasures";
import type { IReportBasis } from "./IReportBasis";
import { askMeasures } from "./askMeasures";
import { askedTime } from "./askedTime";
import { untestedAnswer } from "./untestedAnswer";
import { walkDirections } from "./walkDirections";

/**
 * Tell how far a goal was reached: each wanted direction and both speeds of a frame, or the
 * measure that it wants.
 *
 * A single moment is read before what happens at it. The speed of a body that nothing bears
 * behind the moment is the exception, because it is the one with which the body leaves.
 */
export function answerGoal(
  { context, masses }: IReportBasis,
  number: number,
): readonly IAutoMovieStagingAnswer[] {
  const resolved: IAutoMovieResolvedStatement = context.staging.statements[number]!;
  const { aim } = resolved.statement as AutoMovieResolvedNumbers<IAutoMovieStagingGoal>;
  const time = askedTime(context, resolved);
  if (typeof time === "string")
    return [untestedAnswer(context.motion.interval, null, time)];
  const { interval, side } = time;
  if (aim.type === "measure") {
    const { readers, aim: wanted } = resolveMeasures(
      resolved,
      context.schedule.seconds,
    );
    return askMeasures(
      context,
      null,
      [{ reader: readers[0]!, bounds: wanted!, tolerance: wanted!.tolerance }],
      interval,
      side,
    );
  }

  const answers: IAutoMovieStagingAnswer[] = walkDirections(context, resolved, aim.hold, aim.tolerance, interval.start).flatMap(
    ({ direction, asked }) =>
      typeof asked === "string"
        ? [untestedAnswer(interval, direction, asked)]
        : askMeasures(context, direction, [asked], interval, side),
  );
  const { linear, angular } = aim.velocity ?? {};
  if (linear !== undefined)
    answers.push(...speed("velocity.linear", false, linear, aim.speedTolerance));
  if (angular !== undefined)
    answers.push(...speed("velocity.angular", true, angular, aim.turnTolerance));
  // Two attitudes do not tell a count of turns, and nobody measures it from the hold before.
  if (aim.turns !== undefined)
    answers.push(untestedAnswer(interval, "turns", "count of whole turns"));
  return answers;

  function speed(
    part: string,
    turning: boolean,
    want: IAutoMovieVector3,
    tolerance: AutoMovieResolvedNumbers<IAutoMovieStagingAimFrame>["speedTolerance"],
  ): readonly IAutoMovieStagingAnswer[] {
    const [from, to] = resolved.frames;
    const moved: readonly number[] = frameParts(to!).flatMap(
      (one) => (one.type === "derived" ? [...one.bodies] : [one.body]),
    );
    const leaves: boolean = masses.some(({ bodies, interval: free, loads }) =>
      loads.length === 0 && free.start <= interval.start && interval.start < free.end && moved.some((
        body,
      ) => bodies.includes(body)));
    const seen: AutoMovieCompilerSide = leaves ? "right" : side;
    return askMeasures(
      context,
      part,
      [
        {
          reader: { type: "speed", from: from!, to: to!, turning, want },
          bounds: { least: null, most: boundNumber(0) },
          tolerance: tolerance ?? null,
        },
      ],
      interval,
      seen,
    );
  }
}
