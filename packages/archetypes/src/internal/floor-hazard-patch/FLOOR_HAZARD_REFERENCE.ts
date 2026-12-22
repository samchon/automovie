import type { AutoMovieArchetypeFloorHazardPatch } from "../../models/architecture/structure/AutoMovieArchetypeFloorHazardPatch";

/** One authored footprint and size of each kind, not measured from a spill. */
export const FLOOR_HAZARD_REFERENCE: Readonly<
  Record<
    AutoMovieArchetypeFloorHazardPatch.Kind,
    AutoMovieArchetypeFloorHazardPatch.IReference
  >
> = {
  puddle: {
    footprint: [
      { x: -0.4, z: -0.2 },
      { x: -0.1, z: -0.35 },
      { x: 0.3, z: -0.25 },
      { x: 0.45, z: 0.05 },
      { x: 0.2, z: 0.3 },
      { x: -0.25, z: 0.28 },
      { x: -0.45, z: 0.05 },
    ],
    thickness: 0.004,
    mass: 1.5,
  },
  wetFloorPatch: {
    footprint: [
      { x: -0.6, z: -0.4 },
      { x: 0.5, z: -0.45 },
      { x: 0.65, z: 0.2 },
      { x: 0.1, z: 0.45 },
      { x: -0.55, z: 0.3 },
    ],
    thickness: 0.001,
    mass: 0.6,
  },
};
