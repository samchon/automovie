import type {
  IAutoMovieGarmentWearer,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { garmentLeftAxis } from "../internal/garment-wearer/garmentLeftAxis";
import { garmentWearerRows } from "../internal/garment-wearer/garmentWearerRows";

/** Anatomical landmarks and physical skin points shared by garment consumers. */
export namespace AutoMovieCoreGarmentWearer {
  /** Project the selected span horizontally. A jointless support uses +X left and +Z front. */
  export function leftAxis(
    joints: IAutoMovieGarmentWearer["joints"],
    segment: "pelvis" | "thorax" = "pelvis",
  ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieGeometryError, null> {
    return garmentLeftAxis(joints, segment);
  }

  /**
   * Resolve only declared aliases. Prefer the first accepted copy of each
   * physical point, or its first copy when none are accepted. An identity
   * mapping needs no buffer. Throws for invalid or separated seam aliases.
   */
  export function rows(
    wearer: Pick<IAutoMovieGarmentWearer, "positions" | "physicalVertices">,
    accepts?: (row: number) => boolean,
  ): Uint32Array | undefined {
    return garmentWearerRows(wearer, accepts);
  }
}
