import type {
  IAutoMovieFilmView,
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedLink,
  IAutoMovieRigLoose,
  IAutoMovieRigidTransform,
  IAutoMovieStagedBody,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";

import type { AutoMovieKinematicsStagedNaming } from "../../services/AutoMovieKinematicsStagedNaming";
import { linkFrame } from "./linkFrame";

/** Lay the numbers of a staged sample out by the names of each rig. */
export function nameStagedBodies(
  { motion, sample }: IAutoMovieFilmView.IStaged,
): Record<string, AutoMovieKinematicsStagedNaming.IBody | null> {
  return Object.fromEntries(
    motion.bodies.map((
      { id, rig }: IAutoMovieStagedBody,
      body: number,
    ): [string, AutoMovieKinematicsStagedNaming.IBody | null] => {
      const state: IAutoMovieStagedSampleBody = sample.bodies[body]!;
      if (state.type === "absent") return [id, null];
      return [
        id,
        {
          links: Object.fromEntries(
            rig.links.map((
              link: IAutoMovieResolvedLink,
              number: number,
            ): [string, IAutoMovieRigidTransform] => [
              link.id,
              linkFrame(state, number),
            ]),
          ),
          coordinates: rig.coordinates.map(
            (
              { of, axis, unit }: IAutoMovieResolvedCoordinate,
              number: number,
            ): AutoMovieKinematicsStagedNaming.ICoordinate => ({
              of, axis, unit, value: state.values[number]!,
            }),
          ),
          loose: Object.fromEntries(
            (rig.rig.loose ?? []).flatMap((
              part: IAutoMovieRigLoose,
              number: number,
            ): [string, AutoMovieKinematicsStagedNaming.ILoose][] =>
              part.type === "joints"
                ? []
                : [[part.id, enclose(state.loose[number]!)]],
            ),
          ),
        },
      ];
    }),
  );
}

/** The box along the axes of the world around points of three numbers each. */
function enclose(points: Float32Array): AutoMovieKinematicsStagedNaming.ILoose {
  if (points.length < 3)
    return {
      points: 0,
      min: { x: 0, y: 0, z: 0 },
      max: { x: 0, y: 0, z: 0 },
    };
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (let at: number = 0; at + 2 < points.length; at += 3)
    for (let axis: number = 0; axis < 3; ++axis) {
      const value: number = points[at + axis]!;
      if (value < min[axis]!) min[axis] = value;
      if (value > max[axis]!) max[axis] = value;
    }
  return {
    points: Math.floor(points.length / 3),
    min: { x: min[0], y: min[1], z: min[2] },
    max: { x: max[0], y: max[1], z: max[2] },
  };
}
