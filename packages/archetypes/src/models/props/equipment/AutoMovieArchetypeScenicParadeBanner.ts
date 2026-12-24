import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
} from "@automovie/interface";

import type { ScenicParadeBannerAffordance } from "../../../internal/handheld-accessories/ScenicParadeBannerAffordance";
import type { ScenicParadeBannerDimension } from "../../../internal/handheld-accessories/ScenicParadeBannerDimension";
import { createScenicParadeBannerArchetype } from "../../../internal/handheld-accessories/createScenicParadeBannerArchetype";

/** Constructs the scenic parade banner archetype from its recipe. */
export namespace AutoMovieArchetypeScenicParadeBanner {
  /**
   * A wide parade banner carried as one prop by two performers. The pole bases
   * sit at local Y zero and the panel faces +Z. Use leftGrip on the negative-X
   * pole and rightGrip on the positive-X pole as separate carrier sites on the
   * same motion prop. The panel is fast to each pole along its seam; where the
   * author measured its cloth it hangs limp between them, and `poleGap` brings the
   * two poles nearer to each other. The face site marks
   * the panel center and spans the panel's front, read with model `+Y` up.
   *
   * @param params The set measurements, installed mass and source.
   * @param seed Optional seed recorded with the fixed inputs.
   * @returns A declaration for the model compiler.
   */
  export function create(
    params: AutoMovieArchetypeScenicParadeBanner.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<ScenicParadeBannerAffordance, ScenicParadeBannerDimension> {
    return createScenicParadeBannerArchetype(params, seed);
  }

  /** One finished banner, including both poles. */
  export interface IParams extends Record<ScenicParadeBannerDimension, number> {
    location?: IAutoMovieCompilerLocation;
    /** Scene-unique id. The producer supplies a default when omitted. */
    id?: string;
    /** What was measured of the panel's cloth; absent, the panel is a stiff board. */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }
}
