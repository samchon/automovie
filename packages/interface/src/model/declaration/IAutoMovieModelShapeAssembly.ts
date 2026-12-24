import type { IAutoMovieCompilerUse } from "../../compiler";
import type { IAutoMovieSuppliedModel } from "../IAutoMovieSuppliedModel";
import type { IAutoMovieModelDeclaration } from "./IAutoMovieModelDeclaration";

/**
 * A whole declared model as one part: a carriage's bench, a limber's gun.
 *
 * The assembly part owns a nested scope. A slash inside a part id is literal.
 * The compiler combines its mass with the enclosing model's mass.
 *
 * Follows CadQuery's `assembly.py` (`Assembly.add` and `Assembly._flatten`).
 */
export interface IAutoMovieModelShapeAssembly {
  /** Discriminator. */
  type: "assembly";

  /** The placed model. */
  model: IAutoMovieCompilerUse<IAutoMovieModelDeclaration | IAutoMovieSuppliedModel>;
}
