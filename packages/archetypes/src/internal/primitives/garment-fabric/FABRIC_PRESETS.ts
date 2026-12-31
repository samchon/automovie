import type { IAutoMovieGarmentFabric } from "@automovie/interface";

import type { AutoMovieArchetypeGarmentFabric } from "../../../primitives/garment/AutoMovieArchetypeGarmentFabric";

/**
 * ESTIMATE for thickness, warp, weft, shear, bending, damping and friction in SDK units.
 * The contact coefficient retains the cloth-on-body and cloth-on-cloth estimate of 0.5.
 * @reference [Wang et al., Table 1](https://graphics.berkeley.edu/papers/Wang-DDE-2011-08/Wang-DDE-2011-08.pdf#page=7) for density alone, in kg/m².
 */
export const FABRIC_PRESETS: Readonly<
  Record<AutoMovieArchetypeGarmentFabric.Preset, IAutoMovieGarmentFabric>
> = {
  ribKnit: {
    id: "ribKnit",
    density: 0.276,
    thickness: 0.0014,
    warp: 320,
    weft: 140,
    shear: 45,
    bending: 0.00003,
    damping: 0.02,
    friction: 0.5,
  },
  interlock: {
    id: "interlock",
    density: 0.187,
    thickness: 0.0008,
    warp: 400,
    weft: 220,
    shear: 40,
    bending: 0.00002,
    damping: 0.02,
    friction: 0.5,
  },
  blackDenim: {
    id: "blackDenim",
    density: 0.324,
    thickness: 0.001,
    warp: 1800,
    weft: 1100,
    shear: 130,
    bending: 0.00015,
    damping: 0.03,
    friction: 0.5,
  },
  swimKnit: {
    id: "swimKnit",
    density: 0.204,
    thickness: 0.0006,
    warp: 220,
    weft: 160,
    shear: 30,
    bending: 0.00001,
    damping: 0.02,
    friction: 0.5,
  },
  ponteRoma: {
    id: "ponteRoma",
    density: 0.284,
    thickness: 0.0012,
    warp: 650,
    weft: 450,
    shear: 60,
    bending: 0.00006,
    damping: 0.025,
    friction: 0.5,
  },
  lightweightPolyester: {
    id: "lightweightPolyester",
    density: 0.113,
    thickness: 0.00035,
    warp: 700,
    weft: 500,
    shear: 25,
    bending: 0.000008,
    damping: 0.015,
    friction: 0.5,
  },
};
