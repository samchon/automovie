import type { IAutoMovieEnvironmentDeclaration } from "@automovie/interface";


import { AutoMovieEnvironmentDefaults, AutoMovieEnvironmentFeature, AutoMovieEnvironmentLayout, AutoMovieEnvironmentRide } from "../../index";
import { plainBox } from "../../internal/test/place-changes/plainBox";
import { plainDoor } from "../../internal/test/place-changes/plainDoor";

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
    type: "environment",
    id: "slope",
    seed: 5,
    entries: [
      {
        id: "ground",
        type: "place", content:
          AutoMovieEnvironmentFeature.terrain({
            width: 40,
            depth: 40,
            tolerance: 0.01,
            finish: { color: "#85846a" },
            relief: { type: "plane", risePerZ: 0.1 },
            pads: [
              {
                id: "yard",
                height: { type: "local", height: 2.6 },
                grade: {
                  margin: 0.5,
                  cut: AutoMovieEnvironmentDefaults.GRADED_SLOPE,
                  fill: AutoMovieEnvironmentDefaults.GRADED_SLOPE,
                },
                area: {
                  type: "outline",
                  outline: {
                    type: "polygon",
                    vertices: [
                      { x: 6, z: 22 },
                      { x: 6, z: 30 },
                      { x: 16, z: 30 },
                      { x: 16, z: 22 },
                    ],
                  },
                },
              },
            ],
            paths: [
              {
                id: "street",
                points: [
                  { type: "local", x: 4, z: 4 },
                  { type: "local", x: 32, z: 8 },
                  { type: "local", x: 32, z: 26 },
                  { type: "local", x: 24, z: 36 },
                ],
                width: 3,
                grade: {
                  margin: 0.75,
                  cut: AutoMovieEnvironmentDefaults.GRADED_SLOPE,
                  fill: AutoMovieEnvironmentDefaults.GRADED_SLOPE,
                },
                maximumSlope: 0.12,
              },
            ],
            water: [
              {
                id: "pond",
                height: 1.2,
                finish: { color: "#618ca2" },
                grade: {
                  margin: 0.5,
                  cut: AutoMovieEnvironmentDefaults.GRADED_SLOPE,
                  fill: AutoMovieEnvironmentDefaults.GRADED_SLOPE,
                },
                outline: {
                  type: "polygon",
                  vertices: [
                    { x: 10, z: 11 },
                    { x: 10, z: 16 },
                    { x: 20, z: 16 },
                    { x: 20, z: 12 },
                  ],
                },
              },
            ],
          }),
      },
    ],
  },
  "environment-lift": {
    type: "environment",
    id: "tower",
    seed: 5,
    entries: [
      {
        id: "lift",
        type: "place", content: AutoMovieEnvironmentLayout.lift({
          car: { part: plainBox([1.6, 0.12, 1.6]) },
          entrances: {
            front: {
              site: "top",
              doors: { type: "model", model: { part: plainDoor() }, aperture: "way", joints: ["swing"] },
            },
          },
          stops: { ground: 0, middle: 3.2, roof: 6.4 },
          rest: { stop: "middle", doors: "open" },
          gap: 0.035,
          landingDepth: 1.6,
          unlocking: 0.35,
          build: { wall: 0.05, slab: 0.05, pit: 0.05, overhead: 2.1 },
        }),
      },
    ],
  },
  "environment-ride": {
    type: "environment",
    id: "park",
    seed: 5,
    entries: [
      {
        id: "ride",
        type: "place",
        content: AutoMovieEnvironmentRide.trackedRide({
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
            car: { part: {
              ...plainBox([1.4, 0.2, 2]),
              sites: {
                boarding: {
                  frame: { xyz: [0.6, 0.1, 0.16], xyzw: [0, 0, 0, 1] },
                  surface: { type: "rectangle", width: 0.2, depth: 0.8 },
                },
              },
            } },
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
