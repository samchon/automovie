import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import { declareDinghyPart } from "../../internal/templates/dinghy/declareDinghyPart";

/** A small sailing dinghy with mast, boom, daggerboard and rudder. */
export namespace AutoMovieArchetypeDinghy {
  export type Affordance =
    | "helmTop" | "crewTop" | "boom" | "jib" | "daggerboard" | "rudder"
    | "tillerEnd" | "mainSheet";
  export type Dimension =
    | "length" | "beam" | "draft" | "depth" | "mass" | "mastAhead" | "mastHeight"
    | "boomLength" | "boardDepth" | "rudderDepth";
  export type Colored = "hull" | "deck" | "sail" | "metal";
  export const COLORS: Readonly<Record<Colored, string>> = {
    hull: "#e6e9ec", deck: "#c69b63", sail: "#f2f0e6", metal: "#8b9299",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", beam: "m", draft: "m", depth: "m", mass: "kg", mastAhead: "m",
    mastHeight: "m", boomLength: "m", boardDepth: "m", rudderDepth: "m",
  };
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    length: 3.6, beam: 1.45, draft: 0.15, depth: 0.3, mass: 82, mastAhead: 0.6,
    mastHeight: 5.2, boomLength: 2.2, boardDepth: 0.7, rudderDepth: 0.8,
  };
  export interface IPartParams extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly jib?: "fitted" | "none";
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDinghyPart(params, { colors: COLORS, reference: REFERENCE });
  }
}