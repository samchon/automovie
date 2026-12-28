import type { IAutoMovieVector3 } from "@automovie/interface";

import { of } from "../rigid-transforms/transform";
import { add, scale, subtract } from "../vectors/vector3";
import type { IGrownLimb } from "./IGrownLimb";
import type { IGrowthEnvelope } from "./IGrowthEnvelope";

/**
 * End every limb where it leaves the form, and drop what it would bear beyond.
 *
 * @param metres A point of the growth in the metres of the form. It keeps the shares
 *   along a straight section.
 */
export function pruneLimbs(
  wood: readonly IGrownLimb[],
  metres: (point: IAutoMovieVector3) => IAutoMovieVector3,
  envelope: IGrowthEnvelope,
): IGrownLimb[] {
  const kept: IGrownLimb[] = [];
  // Where each limb stands among the kept ones, and how many sections of it are left.
  const places: number[] = [];
  const reaches: number[] = [];
  for (const [index, limb] of wood.entries()) {
    places[index] = -1;
    const parent: number = limb.parent < 0 ? -1 : places[limb.parent]!;
    if (limb.parent >= 0 && (parent < 0 ||
      limb.at > reaches[limb.parent]!))
      continue;
    let rows: readonly IGrownLimb.IRow[] = limb.rows;
    if (rows.length < 2) continue;
    let reach: number = rows.length - 1;
    let prevWorld: IAutoMovieVector3 = metres(limb.rows[0]!.translation);
    for (let i: number = 0; i < limb.rows.length - 1; ++i) {
      const a: IGrownLimb.IRow = limb.rows[i]!;
      const b: IGrownLimb.IRow = limb.rows[i + 1]!;
      const nextWorld: IAutoMovieVector3 = metres(b.translation);
      const share: number | null = envelope.exit(prevWorld, nextWorld);
      prevWorld = nextWorld;
      if (share === null) continue;
      reach = i + share;
      rows = share === 0
        ? limb.rows.slice(0, i + 1)
        : [...limb.rows.slice(0, i + 1), {
            ...of(add(a.translation, scale(subtract(b.translation, a.translation), share)), a.rotation),
            radius: a.radius + (b.radius - a.radius) * share,
          }];
      break;
    }
    if (rows.length < 2) continue;
    reaches[index] = reach;
    const sections: number = limb.rows.length - 1;
    places[index] = kept.push(reach < sections
      ? { ...limb, parent, rows, length: limb.length * (reach / sections), cut: true }
      : { ...limb, parent }) - 1;
  }
  return kept;
}
