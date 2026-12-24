import type { AutoMovieArchetypeFloorHazardPatch } from "../../models/architecture/structure/AutoMovieArchetypeFloorHazardPatch";
import { WET_FLOOR_FRICTION } from "./WET_FLOOR_FRICTION";

/**
 * One authored outline and depth of each water, and one authored sign.
 *
 * None was measured from a spill or a product. Only the friction is a published
 * value.
 */
export const FLOOR_HAZARD_REFERENCE: {
  readonly [Kind in AutoMovieArchetypeFloorHazardPatch.Kind]: AutoMovieArchetypeFloorHazardPatch.IReference<Kind>;
} = {
  puddle: {
    footprint: [
      { x: -0.44, z: 0.02 },
      { x: -0.43, z: -0.1 },
      { x: -0.36, z: -0.19 },
      { x: -0.26, z: -0.23 },
      { x: -0.17, z: -0.22 },
      { x: -0.08, z: -0.26 },
      { x: 0.03, z: -0.33 },
      { x: 0.16, z: -0.34 },
      { x: 0.27, z: -0.28 },
      { x: 0.33, z: -0.18 },
      { x: 0.41, z: -0.09 },
      { x: 0.46, z: 0.02 },
      { x: 0.42, z: 0.13 },
      { x: 0.32, z: 0.19 },
      { x: 0.21, z: 0.22 },
      { x: 0.12, z: 0.28 },
      { x: 0.0, z: 0.32 },
      { x: -0.12, z: 0.3 },
      { x: -0.21, z: 0.24 },
      { x: -0.31, z: 0.2 },
      { x: -0.4, z: 0.13 },
    ],
    thickness: 0.004,
    friction: WET_FLOOR_FRICTION,
  },
  wetFloorPatch: {
    footprint: [
      { x: -0.63, z: -0.06 },
      { x: -0.6, z: -0.22 },
      { x: -0.49, z: -0.33 },
      { x: -0.33, z: -0.37 },
      { x: -0.16, z: -0.41 },
      { x: 0.03, z: -0.44 },
      { x: 0.22, z: -0.42 },
      { x: 0.39, z: -0.36 },
      { x: 0.53, z: -0.25 },
      { x: 0.61, z: -0.1 },
      { x: 0.62, z: 0.07 },
      { x: 0.53, z: 0.2 },
      { x: 0.4, z: 0.29 },
      { x: 0.24, z: 0.33 },
      { x: 0.09, z: 0.4 },
      { x: -0.09, z: 0.43 },
      { x: -0.26, z: 0.38 },
      { x: -0.42, z: 0.31 },
      { x: -0.55, z: 0.21 },
      { x: -0.62, z: 0.08 },
    ],
    thickness: 0.001,
    friction: WET_FLOOR_FRICTION,
  },
  wetFloorSign: {
    width: 0.3,
    height: 0.65,
    spread: 0.32,
    panel: 0.012,
    mass: 1.2,
  },
};
