import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareBlockPart } from "../../internal/primitives/block/declareBlockPart";
import type { IAutoMovieArchetypeSolid } from "./IAutoMovieArchetypeSolid";

/** Boxes that join by their faces, with `left` on `+X` and `front` on `+Z`. */
export namespace AutoMovieArchetypeBlock {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** One of the six outer faces of a box. */
  export type Face = "bottom" | "top" | "front" | "back" | "left" | "right";

  /** A box centred on its own origin with a mount on each chosen face. */
  export interface IPart extends IAutoMovieArchetypeSolid {
    readonly width: Measure;
    readonly height: Measure;
    readonly depth: Measure;
    /** Face that carries the mount. `"bottom"` when absent. */
    readonly by?: Face;
  }

  /** Declare a box with one port on every face and a mount on a chosen face. */
  export function part(input: IPart): IAutoMoviePartLeaf {
    return declareBlockPart(input);
  }
}
