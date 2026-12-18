import type { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";

/**
 * The cloth and the resolution a capture fits its sports set with.
 *
 * The stiffnesses are the synthetic knit of Core's garment tests and not a
 * measured material, so a picture says nothing about how a real knit drapes or
 * holds. `stretch` admits the 40 % that the legs of the boxer briefs are cut for.
 */
export const HUMAN_CAPTURE_KNIT: Omit<AutoMovieArchetypeUnderwear.IParams, "measures" | "support"> & {
  readonly support: Omit<AutoMovieArchetypeUnderwear.IParams["support"], "at">;
} = {
  support: {
    fabric: {
      id: "knit", density: 0.2, thickness: 0.001, warp: 80, weft: 40,
      shear: 5, bending: 0.002, damping: 0,
    },
    clearance: 0.002,
    stretch: 0.5,
  },
  segments: 8,
  allowance: 0,
  spacing: 0.03,
};
