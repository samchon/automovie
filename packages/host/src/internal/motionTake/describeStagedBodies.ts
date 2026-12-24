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
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  points.forEach((value: number, at: number): void => {
    min[at % 3] = Math.min(min[at % 3]!, value);
    max[at % 3] = Math.max(max[at % 3]!, value);
  });
  return {
    points: points.length / 3,
    min: { x: min[0], y: min[1], z: min[2] },
    max: { x: max[0], y: max[1], z: max[2] },
  };
}
