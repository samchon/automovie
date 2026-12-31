import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMovieModelOutput } from "../model/IAutoMovieModelOutput";
import type { IAutoMovieModelOutputFill } from "../model/IAutoMovieModelOutputFill";
import type { IAutoMovieModelOutputStream } from "../model/IAutoMovieModelOutputStream";
import type { IAutoMoviePartOutputLook } from "./IAutoMoviePartOutputLook";

/**
 * Authored visual output driven by a local channel of a part assembly.
 *
 * Extends {@link IAutoMovieModelOutput.IDeclared} with {@link IAutoMoviePartOutputLook} so
 * an assembly can modulate a child part's own opacity, roughness or emission without
 * naming a model-wide material id. Lowered to {@link IAutoMovieModelOutput} during assembly.
 */
export interface IAutoMoviePartOutput
  extends Omit<IAutoMovieModelOutput.IDeclared, "to" | "factor"> {
  /**
   * Change in each target's output per unit of the channel. The assembly
   * resolves the expression in its own draw before distributing the output
   * to the selected copies.
   */
  readonly factor: IAutoMovieModelDeclaration.IExpression<string>;

  /**
   * Target modulated by this channel. For a fill, bind its share or its
   * depth above the bottom of each room in the assembly's rest frame.
   */
  readonly to:
    | Exclude<IAutoMovieModelOutput["to"], IAutoMovieModelOutputFill | IAutoMovieModelOutputStream>
    | IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutputStream, string>
    | IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutputFill | IAutoMovieModelOutputFill.IByDepth, string>
    | IAutoMoviePartOutputLook;

  /** Draw choice conditions gating whether this output applies. */
  readonly when?: IAutoMovieModelDeclaration.IOccurrence["when"];
}
