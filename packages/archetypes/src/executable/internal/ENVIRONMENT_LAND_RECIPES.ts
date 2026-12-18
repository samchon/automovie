import type { IAutoMovieEnvironmentRecipe } from "@automovie/interface";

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
  Record<string, IAutoMovieEnvironmentRecipe>
> = {
  "environment-land": {
    id: "slope",
    seed: 5,
    items: {
      ground: {
        use: AutoMovieArchetypeEnvironment.terrain({
          size: { width: 40, depth: 40 },
          relief: { kind: "plane", slope: { risePerX: 0, risePerZ: 0.1 } },
          pads: {
            yard: {
              height: 2.6,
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
              maxSlope: 0.12,
            },
          },
          water: {
            pond: {
              height: 1.2,
              outline: [
                { x: 10, z: 11 },
                { x: 10, z: 16 },
                { x: 20, z: 16 },
                { x: 20, z: 12 },
              ],
            },
          },
        }),
      },
    },
  },
  "environment-lift": {
    id: "tower",
    seed: 5,
    items: {
      lift: {
        use: AutoMovieArchetypeEnvironment.lift({
          stops: { ground: 0, middle: 3.2, roof: 6.4 },
          rest: { stop: "middle", doors: "open" },
          gap: 0.035,
          landingDepth: 1.6,
        }),
      },
    },
  },
  "environment-ride": {
    id: "park",
    seed: 5,
    items: {
      ride: {
        use: AutoMovieArchetypeEnvironmentRide.trackedRide({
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
          car: AutoMovieArchetypeEnvironmentRide.coasterCar(),
          boarding: "boarding",
          rest: 10,
          stops: { entry: 3, exit: 8 },
        }),
      },
    },
  },
};
