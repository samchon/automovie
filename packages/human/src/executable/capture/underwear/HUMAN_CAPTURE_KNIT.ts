import type { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";
import type { IAutoMovieStagingResult } from "@automovie/interface";
import { AutoMoviePhysicsClothProperties } from "@automovie/physics";

/** Areal density of the jersey, kg/m². */
const DENSITY: number = 0.2;

/** ESTIMATE: flexural rigidity of the jersey from a bending length of 10 mm, N·m. */
const BENDING: IAutoMovieStagingResult<number> = AutoMoviePhysicsClothProperties.flexuralRigidity({
  density: DENSITY,
  gravity: 9.81,
  bendingLength: 0.01,
});
if (!BENDING.success)
  throw new Error(`Cannot resolve the bending of the capture knit: ${BENDING.errors.map(({ reason }) =>
    reason).join(" ")}`, { cause: BENDING.errors });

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
      id: "knit", density: DENSITY, thickness: 0.001, warp: 80, weft: 40,
      shear: 5, bending: BENDING.value, damping: 0,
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
