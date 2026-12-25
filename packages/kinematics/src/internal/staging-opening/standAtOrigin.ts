import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

/** A body that nothing places: at rest at the origin of the world, with its joints at rest. */
export function standAtOrigin(
  staging: IAutoMovieResolvedStaging,
  body: number,
): IAutoMovieResolvedPose.IBody {
  const still = { x: 0, y: 0, z: 0 };
  const { coordinates } = staging.bodies[body]!.rig;
  return {
    body,
    root: { position: still, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    values: Float64Array.from(coordinates, ({ rest }) => rest),
    velocity: { linear: still, angular: still },
    rates: new Float64Array(coordinates.length),
  };
}
