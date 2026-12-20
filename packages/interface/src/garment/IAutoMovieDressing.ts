import type { IAutoMovieCompilerNode, IAutoMovieCompilerUse } from "../compiler";
import type { IAutoMovieHumanInput } from "../human/IAutoMovieHumanInput";
import type { IAutoMovieModelDeclaration, IAutoMovieSuppliedModel } from "../model";
import type { IAutoMovieGarmentDeclaration } from "./IAutoMovieGarmentDeclaration";
import type { IAutoMovieGarmentSupport } from "./IAutoMovieGarmentSupport";

/** An ordered dressing on one wearer. Reuse a cut through distinct layer ids. */
export interface IAutoMovieDressing extends IAutoMovieCompilerNode {
  readonly type: "dressing";
  readonly wearer: IAutoMovieCompilerUse<IAutoMovieHumanInput | IAutoMovieModelDeclaration | IAutoMovieSuppliedModel>;
  /** Innermost first. Empty removes all layers. */
  readonly layers: readonly IAutoMovieDressing.ILayer[];
}

export namespace IAutoMovieDressing {
  /** Support geometry and attachment are resolved against this dressing's wearer. */
  export interface ILayer extends IAutoMovieCompilerNode, Omit<IAutoMovieGarmentSupport, "wearer"> {
    readonly garment: IAutoMovieCompilerUse<IAutoMovieGarmentDeclaration>;
  }
}
