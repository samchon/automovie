import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAnswer,
} from "@automovie/interface";

import type { ISampled } from "../least-work/ISampled";
import type { ISampledRow } from "../least-work/ISampledRow";
import type { IMeasureOpen } from "../motion-measuring/IMeasureOpen";
import type { IMeasureRange } from "../motion-measuring/IMeasureRange";
import { curveKnots } from "../motion-measuring/curveKnots";
import { instantRange } from "../motion-measuring/instantRange";
import { sampleSeen } from "../motion-measuring/sampleSeen";
import { followTie } from "../stated-ties/followTie";
import { prepareTieGround } from "../stated-ties/prepareTieGround";
import { sampleTie } from "../stated-ties/sampleTie";
import type { IReportBasis } from "./IReportBasis";
import { answerSources } from "./answerSources";
import { askWithin } from "./askWithin";
import { askedTime } from "./askedTime";
import { untestedAnswer } from "./untestedAnswer";

/**
 * Tell how far what a coupling ties lies beyond its law.
 *
 * What is compared is the way beyond the nearer bound, which is 0 inside of both and while the
 * tie does not bind.
 */
export function answerCoupling(
  { context, reads }: IReportBasis,
  number: number,
): readonly IAutoMovieStagingAnswer[] {
  const { staging, pieces } = context;
  const resolved: IAutoMovieResolvedStatement = staging.statements[number]!;
  const time = askedTime(context, resolved);
  if (typeof time === "string")
    return [untestedAnswer(context.motion.interval, null, time)];
  const { interval, side } = time;
  const movement = { ...context, reads };
  const ground = prepareTieGround(staging, number, context.weigh);
  const followed: ReturnType<typeof followTie> = followTie(movement, number, ground);
  const read = (
    second: number,
    from: AutoMovieCompilerSide,
  ): ISampled | string => sampleTie(movement, number, followed, second, from, ground);
  const first: ISampled | string = read(interval.start, side);
  if (typeof first === "string") return [untestedAnswer(interval, null, first)];
  const row: ISampledRow | undefined = first.rows[0];
  if (row === undefined)
    return [untestedAnswer(interval, null, "members of the tie")];

  const { unit, tolerance } = row;
  const sampler = sampleSeen((second, from): IMeasureRange | IMeasureOpen => {
    const seen: ISampled | string = read(second, from);
    // A bound and an equation have tolerances of their own, so the way is counted in that of the begin.
    return typeof seen === "string"
      ? { type: "open", missing: seen, halve: false }
      : instantRange(Math.sign(seen.remains) * seen.weight * tolerance);
  });
  return answerSources(
    null,
    [
      askWithin(
        {
          unit,
          cuts: pieces.flatMap((piece) => [
            piece.interval.start,
            piece.interval.end,
            ...resolved.coordinates
              .filter(({ body }) => body === piece.body)
              .flatMap(({ coordinates }) => Array.from(coordinates))
              .flatMap((coordinate) => {
                const curve = piece.coordinates[coordinate]!;
                return curve === null ? [] : curveKnots(curve, interval);
              }),
          ]),
          enclose: (start, end) => sampler.enclose(start, end),
          read: sampler.read,
        },
        0,
        0,
        tolerance,
      ),
    ],
    false,
    interval,
    side,
    staging.staging.tolerance.time,
  );
}
