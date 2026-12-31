import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartYield,
} from "@automovie/interface";

import { declareSheetLoose } from "../../internal/primitives/sheet/declareSheetLoose";
import { declareSheetPart } from "../../internal/primitives/sheet/declareSheetPart";
import type { IAutoMovieArchetypeSolid } from "../shapes";

/** Limp sheets with one port for every place a fixed join can hold them. */
export namespace AutoMovieArchetypeSheet {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;
  type SheetYield = Extract<IAutoMoviePartYield, { readonly type: "sheet" }>;

  /** A point `[x, y]` of the outline plane, or one directly stated edge pin port. */
  export type IPin = readonly [Measure, Measure] | IEdgePin;

  /** Named pins of one sheet in its outline plane. */
  export type Pins = Readonly<Record<string, IPin>>;

  /** A pin whose port states its held edge segment directly. */
  export interface IEdgePin {
    /** Local frame of the port in the sheet outline plane. */
    readonly frame: IAutoMoviePartLeaf.IPort["frame"];
    /** Held segment in the port's own coordinates, metres. */
    readonly edgeRun: NonNullable<IAutoMoviePartPort["edgeRun"]>;
  }

  /** Inputs of one flat sheet in its own XY plane, facing `+Z`. */
  export interface IInput extends IAutoMovieArchetypeSolid {
    readonly outline: readonly IAutoMovieModelDeclaration.IBind<
      IAutoMovieModelOutlinePoint,
      string
    >[];
    readonly thickness: Measure;
    readonly fabric: IAutoMovieModelDeclaration.IBind<SheetYield["fabric"], string>;
    readonly along: SheetYield["along"];
    readonly open?: Measure;
    readonly source: string;
    readonly pins: Pins;
  }

  /** Inputs of one unheld sheet in its own XY plane, facing `+Z`. */
  export type ILooseInput = Omit<IInput, "pins">;

  /** Declare a limp sheet whose pins hold it where fixed joins meet them. */
  export function part(input: IInput): IAutoMoviePartLeaf {
    return declareSheetPart(input);
  }

  /** Declare a limp sheet with no holds and no pins. */
  export function loose(input: ILooseInput): IAutoMoviePartLeaf {
    return declareSheetLoose(input);
  }
}
