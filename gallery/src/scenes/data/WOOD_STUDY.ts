import { AutoMovieArchetypeEnvironment } from "@automovie/archetypes";
import { AutoMovieGeometryRandom } from "@automovie/geometry";

import type { IWoodStudy } from "../structures/IWoodStudy";

/** Draws the wood's two trees. */
const TREE_SEED: number = AutoMovieGeometryRandom.deriveNumericSeed(5350, "wood/terrain");

/**
 * A wood of 100 oaks and firs on gentle ground, with a meadow strip on its `+Z`
 * side where a shrub, grass, flowers, three rocks and one adult stand beside the
 * nearest trunk.
 *
 * Every review round of the vegetation draws this record, so a change of its
 * ground, sun or cameras makes earlier rounds incomparable.
 */
export const WOOD_STUDY: IWoodStudy = {
  id: "wood",
  seed: 5350,
  origin: { x: -160, y: 0, z: -180 },
  terrain: AutoMovieArchetypeEnvironment.terrain({
    width: 320,
    depth: 260,
    tolerance: 0.01,
    relief: { type: "noise", amplitude: 0.8, wavelength: 60, octaves: 2, roughness: 0.5 },
    finish: { color: "#1f2b0f" },
    plantings: [
      {
        id: "woods/stand",
        area: {
          type: "polygon",
          vertices: [
            { x: 100, z: 60 },
            { x: 220, z: 60 },
            { x: 220, z: 180 },
            { x: 100, z: 180 },
          ],
        },
        spacing: 8,
        count: 100,
        species: [
          AutoMovieArchetypeEnvironment.tree({
            tree: { location: { file: "gallery/src/scenes/data/WOOD_STUDY.ts", line: 42, column: 19 }, kind: "whiteOak", id: "woods/stand/whiteOak" },
            varied: true,
          }, TREE_SEED),
          AutoMovieArchetypeEnvironment.tree({
            tree: { location: { file: "gallery/src/scenes/data/WOOD_STUDY.ts", line: 46, column: 19 }, kind: "douglasFir", id: "woods/stand/douglasFir" },
            varied: true,
          }, TREE_SEED),
        ],
        variation: 1,
      },
    ],
  }),
  plants: [
    { id: "shrub", producer: "createShrub", seed: 1, x: 0.4, z: -3.2, yaw: 20 },
    { id: "grass-0", producer: "createGrass", seed: 1, x: 1.6, z: -1.4, yaw: 0 },
    { id: "grass-1", producer: "createGrass", seed: 2, x: 2.5, z: -2.2, yaw: 130 },
    { id: "grass-2", producer: "createGrass", seed: 3, x: -1.2, z: -2.6, yaw: 250 },
    { id: "flower-0", producer: "createFlower", mass: 0.00213, seed: 1, x: -1.9, z: 1.2, yaw: 10 },
    { id: "flower-1", producer: "createFlower", mass: 0.00213, seed: 2, x: -1.6, z: 0.8, yaw: 35 },
    { id: "flower-2", producer: "createFlower", mass: 0.00213, seed: 3, x: -2.2, z: 0.7, yaw: 330 },
    { id: "flower-3", producer: "createFlower", mass: 0.00213, seed: 4, x: -1.7, z: 1.5, yaw: 355 },
  ],
  rocks: [
    { id: "rock-0", seed: 1, diameter: 0.95, x: 3.4, z: -3.4, yaw: 35 },
    { id: "rock-1", seed: 2, diameter: 0.6, x: 3.2, z: -2.2, yaw: 160 },
    { id: "rock-2", seed: 3, diameter: 0.4, x: -3.2, z: -2, yaw: 280 },
  ],
  // How deep each rock sits, a share of its height chosen for this study.
  sink: 0.12,
  figure: { body: "f1", x: 1.6, z: -6.2, yaw: 20 },
  sun: { elevation: 45, azimuth: -65 },
  views: {
    "wood/whole": {
      position: { x: 0, y: 20, z: 60 },
      target: { x: 0, y: 27, z: -60 },
    },
    "wood/edge": {
      position: { x: 5, height: 1.6, distance: 10 },
      target: { x: 1.4, y: 1.7, z: -6.6 },
    },
    "wood/inside": {
      position: { x: -1, y: 1.93, z: -10 },
      target: { x: -1, y: 6, z: -60 },
    },
  },
};
