import { PENDANT_LAMP_SIZES } from "../../internal/templates/pendantlamp/PENDANT_LAMP_SIZES";
import { PENDANT_LAMP_COLORS } from "../../internal/templates/pendantlamp/PENDANT_LAMP_COLORS";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declarePendantLampPart } from "../../internal/templates/pendantlamp/declarePendantLampPart";
import type { AutoMovieArchetypeLight } from "./AutoMovieArchetypeLight";

/** Declares a suspended lamp with a ceiling hook and downward shade socket. */
export namespace AutoMovieArchetypePendantLamp {
  /** Dimensions resolved in the shared practical-light draw. */
  export type Dimension = AutoMovieArchetypeLight.Dimension;
  /** Ceiling hook, grip, downward light and swing. */
  export type Affordance = "grip" | "hook" | "light" | "swing";
  /** Compatibility create-style parameters. */
  export interface IParams {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    size?: AutoMovieArchetypeLight.Size;
    height?: number;
    shade?: number;
    cord?: number;
    wire?: number;
    wall?: number;
    sway?: number;
    mass: number;
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  /** Coloured parts. */
  export type Colored = "cord" | "shade";
  /** Authored default colours. */
  export const COLORS: Readonly<Record<Colored, string>> = PENDANT_LAMP_COLORS;
  /** Reference mass in kilograms. */
  export const REFERENCE: Readonly<{ mass: number }> = { mass: 1.36 };
  /** The sizes of a pendant lamp as a part. */
  export type PartDimension = "height" | "shade" | "cord" | "wire" | "wall";
  /** One pendant lamp, metres and kilograms. */
  export const SIZES: Readonly<Record<PartDimension | "mass", number>> = PENDANT_LAMP_SIZES;
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  /** Sizes and mass of a pendant lamp. */
  export interface IPartParams extends Readonly<Partial<Record<PartDimension, PartMeasure>>> {
    readonly sway?: number;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }
  /** Declare a lamp that hangs along -Y from its ceiling hook at the origin. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declarePendantLampPart(params);
  }
}
