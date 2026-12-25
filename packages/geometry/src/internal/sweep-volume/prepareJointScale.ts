import type { IAutoMovieSweep } from "@automovie/interface";

import { interpolateMonotone } from "../mesh-sweep/interpolateMonotone";
import type { IPreparedJointScale } from "./IPreparedJointScale";

/** Read the authored scale once at each knot of the settlement profile. */
export function prepareJointScale(
  sweep: IAutoMovieSweep,
  joints: readonly boolean[],
): IPreparedJointScale {
  const stations: number[] = sweep.stations.map(
    (s: Pick<IAutoMovieSweep.IStation, "at">): number => s.at,
  );
  const previous: ((u: number) => number) | null =
    sweep.scale === undefined
      ? null
      : interpolateMonotone({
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
        ...stations,
        ...(sweep.scale ?? []).map((k: IAutoMovieSweep.IKnot): number => k.at),
      ]),
    ].sort((a: number, b: number): number => a - b),
  );
  const jointAt: Set<number> = new Set(
    stations.filter((_: number, k: number): boolean => joints[k]!),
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
