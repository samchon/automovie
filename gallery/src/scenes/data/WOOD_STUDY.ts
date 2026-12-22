import type { IWoodStudy } from "../structures/IWoodStudy";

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
  terrain: {
    size: { width: 320, depth: 260 },
    meshTolerance: 0.01,
    relief: { kind: "noise", height: 0, amplitude: 0.8, wavelength: 60, octaves: 2, roughness: 0.5 },
    color: "#1f2b0f",
    woods: {
      stand: {
        outline: [
          { x: 100, z: 60 },
          { x: 220, z: 60 },
          { x: 220, z: 180 },
          { x: 100, z: 180 },
        ],
        spacing: 8,
        count: 100,
        species: { whiteOak: 1, douglasFir: 1 },
        variation: 1,
        scale: 1,
      },
    },
  },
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
  // Provisional: ProcThreeTree 68fe2ed tunes the same share by hand (`populate` in src/forest/plan.js, MIT).
  sink: 0.12,
  figure: { body: "f1", x: 1.6, z: -6.2, yaw: 20 },
  sun: { elevation: 45, azimuth: -65 },
  views: {
    "wood/whole": {
      position: { x: 0, y: 20, z: 60 },
      target: { x: 0, y: 27, z: -60 },
    },
    "wood/edge": {
      position: { x: 5, y: 1.59, z: 2.12 },
      target: { x: 1.4, y: 1.7, z: -6.6 },
    },
    "wood/inside": {
      position: { x: -1, y: 1.93, z: -10 },
      target: { x: -1, y: 6, z: -60 },
    },
  },
};
