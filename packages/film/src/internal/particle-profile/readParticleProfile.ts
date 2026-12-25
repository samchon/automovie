import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieEffectRecipe,
  IAutoMovieMesh,
} from "@automovie/interface";

import { PARTICLE_PROFILE } from "./PARTICLE_PROFILE";

/**
 * Cover of a particle on its way to the camera: the profile of a card, or for a
 * shape a hard disc of the area that the shape covers in the mean over all of
 * its attitudes.
 *
 * That mean is a quarter of the area of a closed convex surface, by Cauchy's
 * formula, and half of the area of an open sheet.
 */
export function readParticleProfile(
  particle: Pick<IAutoMovieEffectRecipe.IParticle, "profile" | "shape">,
): readonly IAutoMovieEffectRecipe.IParticleCover[] {
  const { shape } = particle;
  if (shape === undefined) return particle.profile ?? PARTICLE_PROFILE;
  const corners: ArrayLike<number> = shape.indices ??
    Array.from({ length: shape.positions.length / 3 }, (_, i) => i);
  let area: number = 0;
  const open: Set<string> = new Set();
  for (let i: number = 0; i < corners.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => point(shape, corners[i + k]!)) as [IPoint, IPoint, IPoint];
    const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    area +=
      AutoMovieGeometryMath.hypot(
        uy * vz - uz * vy,
        uz * vx - ux * vz,
        ux * vy - uy * vx,
      ) / 2;
    // An edge that two triangles run in opposite ways is closed.
    for (const [from, to] of [[a, b], [b, c], [c, a]] as const)
      if (!open.delete(`${to}|${from}`)) open.add(`${from}|${to}`);
  }
  const seen: number = area / (open.size === 0 ? 4 : 2);
  return [{ radius: Math.sqrt(seen / Math.PI), cover: 1 }];
}

type IPoint = readonly [number, number, number];

function point(mesh: IAutoMovieMesh, index: number): IPoint {
  return [0, 1, 2].map((axis) => mesh.positions[index * 3 + axis]!) as unknown as IPoint;
}
