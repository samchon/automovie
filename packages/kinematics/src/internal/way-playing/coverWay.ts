import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedDuration,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IMoving } from "../frame-moving/IMoving";
import { boundMotion } from "../frame-moving/boundMotion";
import { frameMotion } from "../frame-moving/frameMotion";
import { lifeOfFrames } from "../frame-moving/lifeOfFrames";
import { relativeMotion } from "../frame-moving/relativeMotion";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { frameBends } from "../frame-owners/frameBends";
import { lateBends } from "../frame-owners/lateBends";
import { standsOver } from "../frame-owners/standsOver";
import { seenRates } from "../least-work/seenRates";
import type { IWorld } from "../leg-solving/IWorld";
import type { RateBound } from "../mass-movement/RateBound";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import type { ICoveredWay } from "./ICoveredWay";
import { refineCovered } from "./refineCovered";

/**
 * Tell how much way a frame has covered in another one at each second, in a movement that is laid.
 *
 * The time is cut at every bend and knot of both frames. A speed may jump there, so it is read on
 * both sides. Standing spans take one zero-speed step without posing. `refineCovered` halves the
 * moving spans until the rate bounds of both frames prove the length within the staging distance
 * tolerance. Every part of the way counts, also one that leads back.
 *
 * @returns No step where one of the frames does not exist. Where the length is not proven, the best
 *   steps found come with an `undecided` warning.
 */
export function coverWay(
  { timed, movement: { pieces } }: IWorld,
  { frame, in: within }: Pick<IAutoMovieResolvedDuration.IWay, "frame" | "in">,
  interval: IAutoMovieMotionInterval,
): IAutoMovieStagingResult<ICoveredWay> {
  const { staging, schedule: { seconds } } = timed;
  const life: IAutoMovieMotionInterval | null = lifeOfFrames(
    staging,
    seconds,
    [frame, within],
    interval,
  );
  if (life === null) return { success: true, value: [] };
  const seen: ReturnType<typeof boundMotion> = boundMotion(timed, pieces, frame);
  const from: ReturnType<typeof boundMotion> = boundMotion(timed, pieces, within);
  const knots: readonly number[] = secondsWithin(life, [
    ...frameBends(
      staging,
      seconds,
      pieces,
      [frame, within],
      life,
      lateBends([...seconds], [frame, within]),
    ),
    ...(seen?.knots ?? []),
    ...(from?.knots ?? []),
  ]);
  const participating: readonly number[] = [
    ...new Set([...bodiesOfFrame(frame), ...bodiesOfFrame(within)]),
  ];
  const { distance, time } = staging.staging.tolerance;
  const refined: IAutoMovieStagingResult<refineCovered.IRefined> = refineCovered({
    knots,
    stands: (start, end) => standsOver(staging, pieces, participating, { start, end }),
    read: (second, side) => {
      const found: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
        timed,
        pieces,
        [frame, within],
        second,
        side,
      );
      if (!found.success) return found;
      const [of, around] = found.value as readonly [IMoving, IMoving];
      const { values, rates } = relativeMotion(around, of).place;
      return {
        success: true,
        value: {
          rate: [rates[0]!, rates[1]!, rates[2]!],
          apart: Math.sqrt(values[0]! * values[0]! + values[1]! * values[1]! + values[2]! * values[2]!),
        },
      };
    },
    jerk: (start, end, apart) => {
      const there: RateBound = seen === null ? null : seen.rates(start, end);
      const around: RateBound = from === null ? null : from.rates(start, end);
      if (there === null || around === null) return null;
      if (there === "shorter" || around === "shorter") return Infinity;
      return seenRates(around, there, apart, end - start).place[3]!;
    },
    tolerance: { distance, time },
  });
  if (!refined.success) return refined;
  const { steps, open } = refined.value;
  return {
    success: true,
    value: steps,
    ...(open === null
      ? {}
      : {
          warnings: [
            stagingFinding({
              kind: "undecided",
              severity: "warning",
              segments: [],
              value: [open.start, open.end],
              expected: `A covered way that is proven within ${distance} m`,
              reason: `The way covered between ${open.start} s and ${open.end} s ${CAUSES[open.cause]}. The passes follow the best covered way found.`,
              fix: "Allow a larger distance tolerance, or state the frames of this way by curves with a bound.",
            }),
          ],
        }),
  };
}

/** Why a covered way stays open. */
const CAUSES: Readonly<Record<refineCovered.IOpen["cause"], string>> = {
  unbounded: "has no proven bound",
  resolution: "is not proven at the time tolerance",
  stalled: "keeps its bound when it is halved",
  limit: "needs more spans than one call holds",
};
