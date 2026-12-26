import type {
  IAutoMovieFilmView,
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedLink,
  IAutoMovieRigLoose,
  IAutoMovieStagedBody,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";

import type { IMotionTakeBody } from "./IMotionTakeBody";

/**
 * State every body of a staged motion by the names of its rig.
 *
 * @param staged The motion with its sample. The bodies of both have one order.
 * @returns Each body by its id, or `null` where it does not exist at the second.
 */
export function describeStagedBodies(
  staged: IAutoMovieFilmView.IStaged,
): Record<string, IMotionTakeBody | null> {
  return Object.fromEntries(
    staged.motion.bodies.map((
      { id, rig }: IAutoMovieStagedBody,
      body: number,
    ): [string, IMotionTakeBody | null] => {
      const state: IAutoMovieStagedSampleBody = staged.sample.bodies[body]!;
      if (state.type === "absent") return [id, null];
      return [
        id,
        {
          links: Object.fromEntries(
            rig.links.map((
              link: IAutoMovieResolvedLink,
              number: number,
            ): [string, IMotionTakeBody.ILink] => {
              const [x, y, z, qx, qy, qz, qw]: Float64Array = state.frames.subarray(7 * number, 7 * number + 7);
              return [
                link.id,
                { position: { x: x!, y: y!, z: z! }, rotation: { x: qx!, y: qy!, z: qz!, w: qw! } },
              ];
            }),
          ),
          coordinates: rig.coordinates.map(
            (
              { of, axis, unit }: IAutoMovieResolvedCoordinate,
              number: number,
            ): IMotionTakeBody.ICoordinate => ({
              of, axis, unit, value: state.values[number]!,
            }),
          ),
          loose: Object.fromEntries(
            (rig.rig.loose ?? []).flatMap((
              part: IAutoMovieRigLoose,
              number: number,
            ): [string, IMotionTakeBody.ILoose][] =>
              // Loose joints have no points. Their state is that of their coordinates.
              part.type === "joints" ? [] : [[part.id, enclose(state.loose[number]!)]],
            ),
          ),
        },
      ];
    }),
  );
}

/** The box along the axes of the world around the points of a loose part. */
function enclose(points: Float32Array): IMotionTakeBody.ILoose {
  if (points.length < 3)
    return {
      points: 0,
      min: { x: 0, y: 0, z: 0 },
      max: { x: 0, y: 0, z: 0 },
    };
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (let at: number = 0; at + 2 < points.length; at += 3) {
    const x: number = points[at]!;
    const y: number = points[at + 1]!;
    const z: number = points[at + 2]!;
    if (x < min[0]) min[0] = x;
    if (y < min[1]) min[1] = y;
    if (z < min[2]) min[2] = z;
    if (x > max[0]) max[0] = x;
    if (y > max[1]) max[1] = y;
    if (z > max[2]) max[2] = z;
  }
  return {
    points: Math.floor(points.length / 3),
    min: { x: min[0], y: min[1], z: min[2] },
    max: { x: max[0], y: max[1], z: max[2] },
  };
}
