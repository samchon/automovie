import { CLAY_WORKPIECE_REFERENCE } from "../../internal/templates/clayworkpiece/CLAY_WORKPIECE_REFERENCE";
import { CLAY_WORKPIECE_PROFILES } from "../../internal/templates/clayworkpiece/CLAY_WORKPIECE_PROFILES";
import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareClayWorkpiecePart } from "../../internal/templates/clayworkpiece/declareClayWorkpiecePart";

/** Declares wet clay at a throwing stage standing on the origin. */
export namespace AutoMovieArchetypeClayWorkpiece {
  /** The four throwing stages. */
  export type Kind = "mound" | "opened" | "cylinder" | "vessel";

  /** Public places of the clay. */
  export type Affordance = "mount" | "leftOuterWall" | "rightOuterWall" | "inside" | "innerEdge" | "rimTop";

  /** Measurements of the clay. */
  export type Dimension = "baseDiameter" | "bellyDiameter" | "rimDiameter" | "floorDiameter" | "hollowDiameter" | "mouthDiameter" | "height" | "floorThickness" | "mass";

  /** Compatibility create-style parameters. */
  export interface IParams extends Record<Dimension, number> {
    location?: IAutoMovieCompilerLocation;
    kind: Kind;
    id?: string;
    profile?: Partial<IProfile>;
    color?: string;
    later?: readonly IStage[];
  }

  /** One later stage of the same piece. */
  export interface IStage extends Record<Exclude<Dimension, "mass">, number> {
    kind: Kind;
    profile?: Partial<IProfile>;
  }

  /** The wall profile. */
  export interface IProfile {
    belly: number;
    foot: readonly [IRow, IRow];
    shoulder: readonly [IRow, IRow, IRow, IRow];
    round: number;
  }

  /** One profile row. */
  export interface IRow { readonly up: number; readonly into: number }

  /** Estimated profiles of each stage. */
  export const PROFILES: Readonly<Record<Kind, IProfile>> = CLAY_WORKPIECE_PROFILES;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    baseDiameter: "m", bellyDiameter: "m", rimDiameter: "m", floorDiameter: "m",
    hollowDiameter: "m", mouthDiameter: "m", height: "m", floorThickness: "m", mass: "kg",
  };

  /** No stage has a sourced range. */
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = {
    mound: {}, opened: {}, cylinder: {}, vessel: {},
  };

  /** One layout of the same lump at each stage. */
  export const REFERENCE: Readonly<Record<Kind, Readonly<Record<Dimension, number>>>> = CLAY_WORKPIECE_REFERENCE;

  /** The names a caller may choose from. */
  export const CHOICES = { kind: ["mound", "opened", "cylinder", "vessel"] as const } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a clay workpiece is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly kind?: Kind;
    readonly kg?: number;
    readonly profile?: Partial<IProfile>;
    readonly color?: string;
    readonly later?: readonly (IStage | { readonly stretchTo: PartMeasure })[];
  }

  /** Declare wet clay standing on the origin along `+Y`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareClayWorkpiecePart(params);
  }
}
