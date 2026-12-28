import type { IAutoMovieModelOutput } from "../model/IAutoMovieModelOutput";
import type { IAutoMoviePartOutputLook } from "./IAutoMoviePartOutputLook";

/**
 * Authored visual output driven by a local channel of a part assembly.
 *
 * Extends {@link IAutoMovieModelOutput.IDeclared} with {@link IAutoMoviePartOutputLook} so
 * an assembly can modulate a child part's own opacity, roughness or emission without
 * naming a model-wide material id. Lowered to {@link IAutoMovieModelOutput} during assembly.
 */
export interface IAutoMoviePartOutput
  extends Omit<IAutoMovieModelOutput.IDeclared, "to"> {
  /** Target modulated by this channel. */
  readonly to: IAutoMovieModelOutput.IDeclared["to"] | IAutoMoviePartOutputLook;
}
