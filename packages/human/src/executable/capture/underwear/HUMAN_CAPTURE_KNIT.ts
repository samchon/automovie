import type { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";

/**
 * The cloth and the resolution a capture fits its sports set with.
 *
 * This synthetic jersey retains the in-plane stiffnesses of the garment
 * tests. Its estimated bending length is 10 mm. A capture does not measure
 * how a real knit drapes or holds.
 */
export const HUMAN_CAPTURE_KNIT: Omit<AutoMovieArchetypeUnderwear.IParams, "measures" | "support"> & {
  readonly support: Omit<AutoMovieArchetypeUnderwear.IParams["support"], "at">;
} = {
  support: {
    fabric: {
      id: "knit", density: 0.2, thickness: 0.001, warp: 80, weft: 40,
      // ESTIMATE: bending rigidity in N m from mass per area times gravity times length cubed.
      shear: 5, bending: 0.2 * 9.81 * (0.01 * 0.01 * 0.01), damping: 0,
      // ESTIMATE: retain the dimensionless contact coefficient used by the solver.
      friction: 0.5,
    },
    clearance: 0.0008,
    stretch: 0.5,
  },
  segments: 8,
  allowance: 0,
  spacing: 0.015,
};
