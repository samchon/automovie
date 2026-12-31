import type { IAutoMoviePartLeaf } from "@automovie/interface";

import { declareFormMorphPart } from "../../internal/primitives/form-morph/declareFormMorphPart";

/** Leaves whose physical solid transitions across authored rows under one control. */
export namespace AutoMovieArchetypeFormMorph {
  type Form = NonNullable<IAutoMoviePartLeaf["form"]>;

  /** One leaf and its form rows, driven by a named dimensionless control. */
  export interface IInput {
    /** Leaf kept at rest, with its base shape, ports, sites and other fields. */
    readonly part: Omit<IAutoMoviePartLeaf, "type" | "form">;
    /** Public name of the dimensionless control selecting the interpolation row. */
    readonly control: Form["control"];
    /** Shapes, sites and ports by control value, exactly one row stating the base shape. */
    readonly rows: Form["rows"];
    /** Optional law making solid, ports and mass follow the control as well. */
    readonly follows?: NonNullable<Form["follows"]>;
  }

  /** Declare one leaf whose form follows a named control across its rows. */
  export function part(input: IInput): IAutoMoviePartLeaf {
    return declareFormMorphPart(input);
  }
}
