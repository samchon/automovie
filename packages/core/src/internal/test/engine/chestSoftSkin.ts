import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSoftSkin,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A resolved chest bone at a world position, its local and world rotations alike (identity by default). */
export function chestBone(
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 },
): IAutoMovieResolvedBone {
  return { bone: "chest", localRotation: rotation, worldPosition: position, worldRotation: rotation };
}

/** Skin the particles of `actor` to the chest alone, each with a back stop of `radius` at zero distance. */
export function chestSoftSkin(particles: readonly number[], maxDistance: number, radius: number): IAutoMovieSoftSkin {
  return {
    actor: "actor",
    particles: particles.map((particle: number) => ({
      particle,
      weights: [{ bone: "chest", weight: 1 }],
      maxDistance,
      backStop: { distance: 0, radius },
    })),
  };
}
