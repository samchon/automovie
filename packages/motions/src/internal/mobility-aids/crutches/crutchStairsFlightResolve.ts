import type { IAutoMovieMotionHumanCrutchStairs } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { ICrutchStairsFlightClimb } from "./ICrutchStairsFlightClimb";
import type { ICrutchStairsFlightMove } from "./ICrutchStairsFlightMove";

/*
 * The climb's shape and clock from its parameters, refused where the climb's
 * own bounds refuse: a riser above 0.35 of the hip height, a tread shorter
 * than 0.6 of the foot, a rounded count below one or a step of no time.
 * Going up the sound foot steps first, then the crutches; going down the
 * crutches first.
 * Parameter params: The climb.
 * Parameter hipHeight: The body's hip height, metres, or none for a track.
 * Parameter footLength: The body's foot length, metres, or none for a track.
 * Returns: The resolved climb.
 * On a bound the climb refuses.
 */
export function crutchStairsFlightResolve(
  params: IAutoMovieMotionHumanCrutchStairs,
  hipHeight: number | undefined,
  footLength: number | undefined,
): ICrutchStairsFlightClimb {
  const count: number = AutoMovieMotionHumanRefusal.Bound.whole(
    "count",
    params.count,
  );
  const riser: number = params.riser ?? 0.17;
  const tread: number = params.tread ?? 0.28;
  if (hipHeight !== undefined)
    AutoMovieMotionHumanRefusal.Bound.within("riser", riser, 0, 0.35 * hipHeight, "m", "minimum");
  if (footLength !== undefined)
    AutoMovieMotionHumanRefusal.Bound.least("tread", tread, 0.6 * footLength, "m");
  const step: number = params.duration ?? 2;
  AutoMovieMotionHumanRefusal.Bound.above("seconds", step, 0, "s");
  const sign: number = (params.direction ?? "up") === "up" ? 1 : -1;
  const ready: number = step / 4;
  const moves: ICrutchStairsFlightMove[] = Array.from(
    { length: count },
    (_v: unknown, i: number): ICrutchStairsFlightMove => {
      const t: number = ready + i * step;
      return sign > 0
        ? { start: t + step / 2, end: t + step, level: i }
        : { start: t, end: t + step / 2, level: i };
    },
  );
  return {
    sign,
    riser,
    tread,
    start: params.start ?? START,
    ready,
    step,
    moves,
  };
}

/*
 * The first nosing's distance ahead of the toes when the author gives none,
 * metres: the climb's own default (`climbStairsFlight.START`).
 */
const START: number = 0.05;
