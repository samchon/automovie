import {
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";

import type { IHandStage } from "./IHandStage";
import { sameAuthoringValue } from "./sameAuthoringValue";

type Placed = ReturnType<IHandStage["wrist"]>;

/**
 * Join two places of one hand to a stroke that goes from the first to the second
 * and back, `count` times in the window of the first.
 *
 * Both places are read at the instant that is asked for, so each follows its own
 * carrier. Every half cycle moves from rest to rest at minimum jerk.
 */
export function roundTripStage(from: IHandStage, to: IHandStage, count: number): IHandStage {
  const { start, end } = from;
  const { share } = Sampling.prepareMinimumJerk();
  function blend(time: number, first: () => Placed, last: () => Placed): Placed {
    const phase = time <= start || time >= end ? 0 : (((time - start) / (end - start)) * count) % 1;
    if (phase === 0.5) return last();
    const a = first();
    if (!a.success || phase === 0) return a;
    const b = last();
    if (!b.success) return b;
    const u = share(2 * Math.min(phase, 1 - phase));
    return { success: true, value: {
      position: V.prepareLerp(a.value.position, b.value.position)(u),
      rotation: Q.prepareSlerp(a.value.rotation, b.value.rotation)(u),
    } };
  }
  function alone({ fixed, independent }: IHandStage): IHandStage["independent"] {
    return fixed ? () => ({ success: true, value: fixed }) : independent;
  }
  const first = alone(from);
  const last = alone(to);
  return {
    ...from, fixed: undefined,
    independent: first && last
      ? (instant) => blend(instant.filmSecond, () => first(instant), () => last(instant)) : undefined,
    // One choice lasts for the whole stroke, so only what both places leave open is open.
    free: sameAuthoringValue(from.free, to.free) ? from.free : [],
    wrist: (instant, owner, returningStroke) => blend(
      // The return half of a stroke, run backwards from its start, leads to that start.
      returningStroke ? 2 * start - instant.filmSecond : instant.filmSecond,
      () => from.wrist(instant, owner), () => to.wrist(instant, owner)),
  };
}
