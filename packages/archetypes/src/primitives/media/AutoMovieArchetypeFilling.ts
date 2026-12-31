import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareFillingPart } from "../../internal/primitives/filling/declareFillingPart";

/** Drawn contents in a closed room, weighed up to a driven resting level. */
export namespace AutoMovieArchetypeFilling {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Material and look without shape, weight or hollow: the contents are drawn only. */
  export type Look = Omit<
    IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>,
    "shape" | "weight" | "hollow"
  >;

  /** The closed room as a shape in its own frame, with `+Y` up. */
  export type Room = IAutoMoviePartLeaf["element"]["shape"];

  /** Level of the contents at rest: a share of the room or a depth above its lowest point. */
  export type Level =
    | { readonly share: Measure }
    | { readonly depth: Measure };

  /** Inputs of a filling: its room, resting level, weight rule and look. */
  export type IInput = {
    readonly room: Room;
    readonly level: Level;
    /** Greatest slope at which its surface stands still, degrees; level when absent. */
    readonly repose?: Measure;
    readonly look: Look;
  } & (
    | { readonly density: Measure; readonly mass?: never }
    | { readonly mass: Measure; readonly density?: never }
    | { readonly density?: never; readonly mass?: never }
  );

  /** State drawn contents in one room with a control from empty to full. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareFillingPart(input);
  }
}
