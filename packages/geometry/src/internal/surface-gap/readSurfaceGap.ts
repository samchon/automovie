import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { separateCores } from "../shape-separation/separateCores";
import type { ISurfaceGap } from "./ISurfaceGap";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapWorkspace } from "./ISurfaceGapWorkspace";
import { copySeparation } from "./copySeparation";
import { findNearestSurfaces } from "./findNearestSurfaces";
import { gatherNearestSurfaces } from "./gatherNearestSurfaces";
import { holdsSurface } from "./holdsSurface";
import { partSurfaces } from "./partSurfaces";

/**
 * Read the gap between two placed surfaces of any kind: above 0 their distance, below 0 the length
 * of a shift that parts them, with the place on each surface and the unit normal from A to B.
 *
 * While both move the gap changes by `normal · (v_b(at b) − v_a(at a))`. Where several places are as
 * near with one normal, the middle of all of them stands for them. The answer depends on the two places
 * alone, and on no reading before.
 *
 * @param placeA Place of A's frame in a common frame, with a unit quaternion.
 * @param within Give up once they are known to be at least this far apart.
 * @param work Made by `createSurfaceGapWorkspace` for these two among others.
 * @param out Receives the reading.
 * @returns Whether they are nearer than `within`. Only then is `out` written.
 */
export function readSurfaceGap(
  a: ISurfaceGapBody,
  placeA: IAutoMovieRigidTransform,
  b: ISurfaceGapBody,
  placeB: IAutoMovieRigidTransform,
  within: number,
  work: ISurfaceGapWorkspace,
  out: ISurfaceGap,
): boolean {
  place(placeA, 0);
  place(placeB, 7);
  if (
    a.cores !== null &&
    b.cores !== null &&
    a.cores.length === 1 &&
    b.cores.length === 1
  ) {
    if (
      !separateCores(a.cores[0]!, work.placed, 0, b.cores[0]!, work.placed, 7, within, work.separation, out)
    )
      return false;
    out.least = true;
    out.spread = 0;
    return true;
  }
  // A cut has to be known however deep the caller asks.
  const distance: number = findNearestSurfaces(
    a,
    b,
    within > 0 ? within : Number.EPSILON * (a.reach + b.reach),
    work,
  );
  if (distance <= 0 || holdsSurface(a, b, work)) partSurfaces(a, b, distance, work, out);
  else {
    if (!(distance < within)) return false;
    gatherNearestSurfaces(a, b, distance, work);
    copySeparation(work.best, out);
    out.least = true;
  }
  out.spread = a.spread + b.spread;
  return out.distance < within;

  function place(
    { position, rotation }: IAutoMovieRigidTransform,
    at: number,
  ): void {
    const { placed } = work;
    placed[at] = position.x;
    placed[at + 1] = position.y;
    placed[at + 2] = position.z;
    placed[at + 3] = rotation.x;
    placed[at + 4] = rotation.y;
    placed[at + 5] = rotation.z;
    placed[at + 6] = rotation.w;
  }
}
