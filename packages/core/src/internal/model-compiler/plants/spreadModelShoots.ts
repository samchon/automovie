import type { IAutoMovieModelShapeGrowth } from "@automovie/interface";

import { prepareSlerp } from "../../rotation/quaternion/prepareSlerp";
import type { IModelGrownLimb } from "./IModelGrownLimb";

/** Where a limb bears a limb or a leaf. */
export interface IModelShoot extends IModelGrownLimb.IRing {
  /** Share of the bearing limb's length from its base. */
  readonly at: number;

  /** Turn about the bearing limb, degrees. */
  readonly turn: number;
}

/**
 * Spread shoots along and round a limb.
 *
 * `generateChildBranches` and `generateLeaves` of ez-tree `dcf309bd86`
 * (`src/lib/tree.js`): one shoot in each equal stretch from `start` on and one in
 * each equal sector round the limb, with the sectors shuffled so that height and
 * side stay unrelated. Between two rings the frame is the interpolated one; the
 * original runs that interpolation backwards, which this does not repeat.
 */
export function spreadModelShoots(
  draw: () => number,
  rings: readonly IModelGrownLimb.IRing[],
  { count, start }: Pick<IAutoMovieModelShapeGrowth.IBearing, "count" | "start">,
): IModelShoot[] {
  if (!Number.isInteger(count) || count < 0)
    throw new Error(`its ${count} shoots are no whole number`);
  if (!(start >= 0 && start < 1))
    throw new Error(`its first shoot at ${start} lies off the limb`);
  const offset: number = draw();
  const sectors: number[] = Array.from({ length: count }, (_: unknown, i) => i);
  for (let last: number = count - 1; last > 0; --last) {
    const other: number = Math.floor(draw() * (last + 1));
    [sectors[last], sectors[other]] = [sectors[other]!, sectors[last]!];
  }
  return sectors.map((sector: number, i: number): IModelShoot => {
    const at: number = start + ((i + draw()) * (1 - start)) / count;
    const turn: number = 360 * (offset + (sector + draw() - 0.5) / count);
    const place: number = at * (rings.length - 1);
    const low: number = Math.min(Math.floor(place), rings.length - 2);
    const a: IModelGrownLimb.IRing = rings[low]!;
    const b: IModelGrownLimb.IRing = rings[low + 1]!;
    const share: number = place - low;
    const mix = (from: number, to: number): number => from + (to - from) * share;
    return {
      at,
      turn,
      position: {
        x: mix(a.position.x, b.position.x),
        y: mix(a.position.y, b.position.y),
        z: mix(a.position.z, b.position.z),
      },
      rotation: prepareSlerp(a.rotation, b.rotation)(share),
      radius: mix(a.radius, b.radius),
    };
  });
}
