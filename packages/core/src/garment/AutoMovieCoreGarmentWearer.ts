import type {
  IAutoMovieGarmentWearer,
  IAutoMovieGeometryError,
  IAutoMovieHumanCanonicalBody,
  IAutoMovieResult,
} from "@automovie/interface";

import { garmentProfileWearer } from "../internal/garment-wearer/garmentProfileWearer";

/** Anatomical landmarks and physical skin points shared by garment consumers. */
export namespace AutoMovieCoreGarmentWearer {
  /**
   * Read a body's colliders as the surface a garment lies on, in the body's
   * rest frame. Each collider is closed by itself, so neighbours may overlap;
   * shapes for the simulation alone stay out.
   */
  export function body(
    body: Pick<IAutoMovieHumanCanonicalBody.IBody, "profile">,
  ): IAutoMovieResult<IAutoMovieGarmentWearer, IAutoMovieGeometryError, null> {
    return garmentProfileWearer(body.profile);
  }
}
