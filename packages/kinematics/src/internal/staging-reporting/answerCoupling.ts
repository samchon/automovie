import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAnswer,
} from "@automovie/interface";

import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { borneBodies } from "../frame-owners/borneBodies";
import type { ISampled } from "../least-work/ISampled";
import type { ISampledRow } from "../least-work/ISampledRow";
import type { IMeasureOpen } from "../motion-measuring/IMeasureOpen";
import type { IMeasureRange } from "../motion-measuring/IMeasureRange";
import { curveKnots } from "../motion-measuring/curveKnots";
import { instantRange } from "../motion-measuring/instantRange";
import { meterSource } from "../motion-measuring/meterSource";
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
  const memberBodies: ReadonlySet<number> = borneBodies(staging, pieces, [
    ...resolved.coordinates.map(({ body }) => body),
    ...resolved.frames.flatMap(bodiesOfFrame),
  ]);
  const coordsByBody: Map<number, number[]> = new Map();
  for (const { body, coordinates } of resolved.coordinates) {
    let list: number[] | undefined = coordsByBody.get(body);
    if (list === undefined) {
      list = [];
      coordsByBody.set(body, list);
    }
    for (let i: number = 0; i < coordinates.length; ++i) list.push(coordinates[i]!);
  }
  const cuts: number[] = [];
  for (const piece of pieces) {
    if (!memberBodies.has(piece.body)) continue;
    cuts.push(piece.interval.start, piece.interval.end);
    const ownCoords = coordsByBody.get(piece.body);
    if (ownCoords !== undefined) {
      for (let i: number = 0; i < ownCoords.length; ++i) {
        const curve = piece.coordinates[ownCoords[i]!]!;
        if (curve !== null)
          for (const second of curveKnots(curve, interval)) cuts.push(second);
      }
    }
  }
  return answerSources(
    null,
    [
      askWithin(
        meterSource({
          unit,
          cuts,
          enclose: (start, end) => sampler.enclose(start, end),
          read: sampler.read,
        }, context.work),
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
