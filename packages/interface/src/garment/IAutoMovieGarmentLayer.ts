import type { IAutoMovieMaterial } from "../material/IAutoMovieMaterial";
import type { IAutoMovieGarmentHistory } from "./IAutoMovieGarmentHistory";

/** A visible garment and its finish, shared by preview and delivery. */
export interface IAutoMovieGarmentLayer {
  readonly history: IAutoMovieGarmentHistory;
  /**
   * Any material, whose id must match the recorded material generation. Images
   * lie on the texture coordinates that the recorded surface carries. An
   * omitted `opacity` is `baseColor.a`, or one where that is null; both sides
   * show unless `doubleSided` is false; every other omitted field keeps the
   * plain surface.
   */
  readonly finish: Pick<IAutoMovieMaterial, "id" | "baseColor" | "metallic" | "roughness"> &
    Partial<IAutoMovieMaterial>;
}
