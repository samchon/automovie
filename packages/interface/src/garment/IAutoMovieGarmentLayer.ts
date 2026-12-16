import type { IAutoMovieMaterial } from "../material/IAutoMovieMaterial";
import type { IAutoMovieGarmentHistory } from "./IAutoMovieGarmentHistory";

/** A visible garment and its opaque untextured finish, shared by preview and delivery. */
export interface IAutoMovieGarmentLayer {
  readonly history: IAutoMovieGarmentHistory;
  /** Material id must match the recorded material generation. */
  readonly finish: Pick<IAutoMovieMaterial, "id" | "baseColor" | "metallic" | "roughness">;
}
