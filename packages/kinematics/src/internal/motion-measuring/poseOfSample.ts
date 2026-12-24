import type {
  IAutoMovieResolvedPose,
  IAutoMovieStagedSamplePresent,
} from "@automovie/interface";

/** The root and the coordinates of a body that was read with its rates. */
export function poseOfSample(
  body: number,
  { frames, velocities, values, rates }: IAutoMovieStagedSamplePresent,
): IAutoMovieResolvedPose.IBody {
  const [x, y, z, qx, qy, qz, qw] = frames;
  const [vx, vy, vz, wx, wy, wz] = velocities ?? [];
  return {
    body,
    root: {
      position: { x: x!, y: y!, z: z! },
      rotation: { x: qx!, y: qy!, z: qz!, w: qw! },
    },
    values,
    velocity: velocities && { linear: { x: vx!, y: vy!, z: vz! }, angular: { x: wx!, y: wy!, z: wz! } },
    rates,
  };
}
