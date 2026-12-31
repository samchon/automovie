import type {
  AutoMovieModelUnit,
  IAutoMovieEnvironmentWay,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { DRAWBRIDGE_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeDrawbridge/DRAWBRIDGE_CONSTANTS";
const { DRAWBRIDGE_BUILD, DRAWBRIDGE_COLORS, DRAWBRIDGE_REFERENCE, DRAWBRIDGE_UNITS } = DRAWBRIDGE_CONSTANTS;
import { declareDrawbridgePart } from "../../internal/templates/AutoMovieArchetypeDrawbridge/declareDrawbridgePart";
import { declareDrawbridgeWay } from "../../internal/templates/AutoMovieArchetypeDrawbridge/declareDrawbridgeWay";

/** Hinged timber drawbridge deck with heel, toe and corner contacts. */
export namespace AutoMovieArchetypeDrawbridge {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Contact and joint identifiers of a drawbridge. */
  export type Affordance = "leaf" | "top" | "heel" | "toe" | "leftCorner" | "rightCorner";

  export type Dimension = "length" | "width" | "plank" | "beam" | "beamDepth" | "joint" | "pin" | "raise";
  export type Colored = "planks" | "beams" | "pin" | "sills";

  /** Sill and rest block dimensions in metres. */
  export interface ISupport {
    readonly height: number;
    readonly depth: number;
  }

  /** Optional deck construction overrides, metres unless stated. */
  export interface IBuild {
    readonly planks: number;
    readonly joint: number;
    readonly sill: Partial<ISupport>;
    readonly rest: Partial<ISupport>;
  }

  export const BUILD: Readonly<IBuild> = DRAWBRIDGE_BUILD;

  export const COLORS: Readonly<Record<Colored, string>> = DRAWBRIDGE_COLORS;

  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = DRAWBRIDGE_UNITS;

  /** Reference dimensions of a lowered timber drawbridge. */
  export const REFERENCE = DRAWBRIDGE_REFERENCE;

  /** Top surface site name for environment `grounds`. */
  export const GROUNDS: readonly Affordance[] = ["top"];

  /** Authored inputs of one Drawbridge construction. */
  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly build?: Readonly<{
      readonly planks?: number;
      readonly joint?: number;
      readonly sill?: Partial<ISupport>;
      readonly rest?: Partial<ISupport>;
    }>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export type IInput = IPartParams;

  /** What a way over the bridge joins; its name is `top` when absent. */
  export interface IWayProps
    extends Pick<IAutoMovieEnvironmentWay, "from" | "to" | "height" | "direction"> {
    readonly id?: string;
  }

  /** Hinged timber drawbridge deck with heel, toe and corner contacts. */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDrawbridgePart(input);
  }

  /** The way over the lowered leaf from the gate to the far side, opened and closed by the leaf joint. */
  export function way(props: IWayProps): IAutoMovieEnvironmentWay {
    return declareDrawbridgeWay(props);
  }
}
