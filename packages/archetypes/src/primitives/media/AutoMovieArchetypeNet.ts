import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
  IAutoMovieModelShapePattern,
  IAutoMoviePartAssembly,
  IAutoMoviePartYield,
} from "@automovie/interface";

import { declareNetPart } from "../../internal/primitives/net/declareNetPart";
import type { IAutoMovieArchetypeSolid } from "../shapes/IAutoMovieArchetypeSolid";
import type { AutoMovieArchetypeSheet } from "./AutoMovieArchetypeSheet";

/** A net of drawn strands over one panel that carries its mass and collider. */
export namespace AutoMovieArchetypeNet {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;
  type SheetYield = Extract<IAutoMoviePartYield, { readonly type: "sheet" }>;

  /** Measured cloth that makes the panel limp. */
  export interface ILimp {
    readonly fabric: IAutoMovieModelDeclaration.IBind<SheetYield["fabric"], string>;
    readonly along: SheetYield["along"];
    readonly open?: Measure;
    readonly source: string;
  }

  /** Pins of one net panel in its outline plane. */
  export type Pins = Readonly<Record<string, AutoMovieArchetypeSheet.IPin>>;

  /** Inputs shared by stiff and limp nets. */
  export interface IBase {
    readonly matter: IAutoMovieArchetypeSolid["matter"];
    readonly outline: readonly IAutoMovieModelDeclaration.IBind<
      IAutoMovieModelOutlinePoint,
      string
    >[];
    readonly twine: Measure;
    readonly families: readonly IAutoMovieModelDeclaration.IBind<
      IAutoMovieModelShapePattern.IFamily,
      string
    >[];
    readonly weave?: true;
    readonly backing: Measure;
  }

  /** A stiff net with a fixed base at the outline origin and optional pins. */
  export interface IStiffInput extends IBase {
    readonly limp?: undefined;
    readonly pins?: Pins;
  }

  /** A limp net held only at its pins, whose panel yields and carries the strands. */
  export interface ILimpInput extends IBase {
    readonly limp: ILimp;
    readonly pins: Pins;
  }

  /** Inputs of one net, stiff or limp. */
  export type IInput = IStiffInput | ILimpInput;

  /** Declare a net of drawn strands and one physical panel. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareNetPart(input);
  }
}
