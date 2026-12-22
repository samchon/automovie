import type { IAutoMovieEnvironmentDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { AutoMovieArchetypeEnvironmentRide } from "../../environments/AutoMovieArchetypeEnvironmentRide";

/**
 * The places on open ground that the capture module draws, by subject name.
 *
 * `environment-land` is a slope with a pad cut into it and filled out of it, a
 * path that climbs it through two bends and a pond. `environment-lift` is a lift
 * in its own shaft with three stops, its car open at the middle one.
 * `environment-ride` is a closed track that climbs, banks and comes back to its
 * platform, with the car between its two stations.
 */
export const ENVIRONMENT_LAND_RECIPES: Readonly<
  Record<string, IAutoMovieEnvironmentDeclaration>
> = {
  "environment-land": {
    type: "environment", location: { file: "src/executable/internal/ENVIRONMENT_LAND_RECIPES.ts", line: 21, column: 5 },
    id: "slope",
    seed: 5,
    entries: [
      {
        id: "ground",
        type: "place", location: { file: "src/executable/internal/ENVIRONMENT_LAND_RECIPES.ts", line: 27, column: 9 }, content:
          AutoMovieArchetypeEnvironment.terrain({ file: "src/executable/internal/ENVIRONMENT_LAND_RECIPES.ts", line: 28, column: 11 },
            {
              size: { width: 40, depth: 40 },
              meshTolerance: 0.01,
              color: "#85846a",
              relief: { kind: "plane", height: 0, slope: { risePerX: 0, risePerZ: 0.1 } },
              pads: {
                yard: {
                  height: 2.6,
                  shoulder: 1,
                  slope: AutoMovieArchetypeEnvironment.GRADED_SLOPE,
                  outline: [
                    { x: 6, z: 22 },
                    { x: 6, z: 30 },
                    { x: 16, z: 30 },
                    { x: 16, z: 22 },
                  ],
                },
              },
              paths: {
                street: {
                  points: [
                    { x: 4, z: 4 },
                    { x: 32, z: 8 },
                    { x: 32, z: 26 },
                    { x: 24, z: 36 },
                  ],
                  width: 3,
                  shoulder: 1.5,
                  maxSlope: 0.12,
                  slope: AutoMovieArchetypeEnvironment.GRADED_SLOPE,
                },
              },
              water: {
                pond: {
                  height: 1.2,
                  color: "#618ca2",
                  shoulder: 1,
                  slope: AutoMovieArchetypeEnvironment.GRADED_SLOPE,
                  outline: [
                    { x: 10, z: 11 },
                    { x: 10, z: 16 },
                    { x: 20, z: 16 },
                    { x: 20, z: 12 },
                  ],
                },
              },
            },

          ),
      },
    ],
  },
  "environment-lift": {
    type: "environment", location: { file: "src/executable/internal/ENVIRONMENT_LAND_RECIPES.ts", line: 74, column: 5 },
    id: "tower",
    seed: 5,
    entries: [
      {
        id: "lift",
        type: "place", location: { file: "src/executable/internal/ENVIRONMENT_LAND_RECIPES.ts", line: 80, column: 9 }, content: AutoMovieArchetypeEnvironment.lift({ file: "src/executable/internal/ENVIRONMENT_LAND_RECIPES.ts", line: 77, column: 129 },
            {
              stops: { ground: 0, middle: 3.2, roof: 6.4 },
              rest: { stop: "middle", doors: "open" },
              gap: 0.035,
              landingDepth: 1.6,
              car: { mass: 750, wall: 0.05, leaf: 0.03 },
            },
            5,
          ),
      },
    ],
  },
  "environment-ride": {
    type: "environment", location: { file: "src/executable/internal/ENVIRONMENT_LAND_RECIPES.ts", line: 95, column: 5 },
    id: "park",
    seed: 5,
    entries: [
      {
        id: "ride",
        type: "place", location: { file: "src/executable/internal/ENVIRONMENT_LAND_RECIPES.ts", line: 101, column: 9 },
        content: AutoMovieArchetypeEnvironmentRide.trackedRide({
            path: {
              points: [
                { x: 0, y: 1, z: 0 },
                { x: 0, y: 1, z: 12 },
                { x: 0, y: 1, z: 18 },
                { x: -8, y: 3, z: 26 },
                { x: -16, y: 4, z: 18 },
                { x: -16, y: 4, z: -6 },
                { x: -8, y: 3, z: -14 },
                { x: 0, y: 1, z: -6 },
              ],
              closed: true,
              tilt: [0, 0, 0, -25, -25, -25, -25, 0],
            },
            car: AutoMovieArchetypeEnvironmentRide.coasterCar({ file: "src/executable/internal/ENVIRONMENT_LAND_RECIPES.ts", line: 117, column: 18 }),
            boarding: "boarding",
            rest: 10,
            stops: { entry: 3, exit: 8 },
            rail: { gauge: 1.2, width: 0.1, height: 0.12 },
            platform: { length: 3, width: 1.5, thickness: 0.18 },
          }),
      },
    ],
  },
};
