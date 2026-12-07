import type { IAutoMovieSweep } from "@automovie/interface";

import { interpolateSpline } from "../mesh-sweep/interpolateSpline";
import type { IPreparedJointScale } from "./IPreparedJointScale";

/** Read the authored scale once at each knot of the settlement profile. */
export function prepareJointScale(
  sweep: IAutoMovieSweep,
  joints: readonly boolean[],
): IPreparedJointScale {
  const previous: ((u: number) => number) | null =
    sweep.scale === undefined
      ? null
      : interpolateSpline({
          knots: sweep.scale.map((k: IAutoMovieSweep.IKnot): number => k.at),
          values: sweep.scale.map(
            (k: IAutoMovieSweep.IKnot): number => k.value,
          ),
        });
  const knots: Float64Array = Float64Array.from(
    [
      ...new Set([
        0,
        1,
        ...sweep.stations.map((s: IAutoMovieSweep.IStation): number => s.at),
        ...(sweep.scale ?? []).map((k: IAutoMovieSweep.IKnot): number => k.at),
      ]),
    ].sort((a: number, b: number): number => a - b),
  );
  const jointAt: Set<number> = new Set(
    sweep.stations
      .filter((_: IAutoMovieSweep.IStation, k: number): boolean => joints[k]!)
      .map((s: IAutoMovieSweep.IStation): number => s.at),
  );
  const base: Float64Array = Float64Array.from(
    knots,
    (at: number): number => previous?.(at) ?? 1,
  );
  const joint: Uint8Array = Uint8Array.from(
    knots,
    (at: number): number => (jointAt.has(at) ? 1 : 0),
  );
  return {
    knots,
    scaleAtKnot: (index: number, factor: number): number =>
      base[index]! * (joint[index] === 1 ? factor : 1),
  };
}
