import { AutoMovieGeometryMath as M } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { CLIP_DEGENERATE } from "./CLIP_DEGENERATE";
import type { IClipMotion } from "./IClipMotion";
import { solveJointAngles } from "./solveJointAngles";

/**
 * Bring the turning coordinates of a joint into their ranges.
 *
 * The one that is farthest outside is set to its bound and held, and the others are
 * found again as near to the attitude as they then come. This ends after as many rounds
 * as there are coordinates. The swing of a ball is shortened along itself onto its
 * border, and its twist is set to its bound.
 *
 * @param range The range of a coordinate at given degrees of all of them.
 * @returns The degrees and by how many each coordinate was cut.
 */
export function clampJointAngles(
  motion: IClipMotion,
  wanted: IAutoMovieQuaternion,
  held: readonly boolean[],
  angles: readonly number[],
  range: (index: number, angles: readonly number[]) => IAutoMovieRigRange,
): { readonly angles: readonly number[]; readonly cut: readonly number[] } {
  const cut: number[] = angles.map(() => 0);
  let values: number[] = [...angles];
  const bring = (index: number): void => {
    const { least, most } = range(index, values);
    const value: number = Math.min(most, Math.max(least, values[index]!));
    cut[index] = Math.abs(value - values[index]!);
    values[index] = value;
  };
  if (motion.ball) {
    const shares: number[] = [0, 1].map((index) => {
      const { least, most } = range(index, values);
      const value: number = values[index]!;
      const bound: number = value > 0 ? most : -least;
      return value === 0 ? 0 : bound > 0 ? value / bound : Infinity;
    });
    // A side without any room gives up its part first, and the other one keeps its own.
    const closed: readonly boolean[] = shares.map(
      (share) => share === Infinity,
    );
    const length: number = M.hypot(
      closed[0] ? 0 : shares[0]!,
      closed[1] ? 0 : shares[1]!,
    );
    for (const index of [0, 1]) {
      const value: number = closed[index]
        ? 0
        : length > 1
          ? values[index]! / length
          : values[index]!;
      cut[index] = Math.abs(value - values[index]!);
      values[index] = value;
    }
    bring(2);
    return { angles: values, cut };
  }
  const fixed: boolean[] = [...held];
  for (;;) {
    let farthest: number = -1;
    let excess: number = CLIP_DEGENERATE;
    values.forEach((value, index) => {
      if (fixed[index]) return;
      const { least, most } = range(index, values);
      const outside: number = Math.max(value - most, least - value);
      if (outside <= excess) return;
      excess = outside;
      farthest = index;
    });
    if (farthest < 0) break;
    bring(farthest);
    fixed[farthest] = true;
    const before: readonly number[] = values;
    values = solveJointAngles(motion, wanted, fixed, before)[0]!.angles.map((
      angle,
      index,
    ) =>
      fixed[index] ? before[index]! : angle + 360 * Math.round((before[index]! - angle) / 360));
  }
  // What is left outside is rounding.
  values.forEach((value, index) => {
    const { least, most } = range(index, values);
    if (!held[index]) values[index] = Math.min(most, Math.max(least, value));
  });
  return { angles: values, cut };
}
