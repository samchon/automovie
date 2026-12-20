import type { IAutoMovieCompilerUse } from "../../../compiler";
import type { IAutoMovieDressing } from "../../../garment/IAutoMovieDressing";

/** Resolve the sewn topology, mass, closures and material from one authored layer. */
export interface IAutoMovieMotionGarmentLayer {
  readonly type: "layer";
  readonly dressing: IAutoMovieCompilerUse<IAutoMovieDressing>;
  /** Literal layer id, independent of its position in the dressing. */
  readonly layer: string;
}
