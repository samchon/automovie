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
  export const PROFILES: Readonly<Record<Kind, IProfile>> = {
    mound: { belly: 0.3, foot: [{ up: 0.3, into: 0.5 }, { up: 0.6, into: 0.84 }], shoulder: [{ up: 0.55, into: 0.07 }, { up: 0.75, into: 0.26 }, { up: 0.9, into: 0.58 }, { up: 0.98, into: 1 }], round: 0.25 },
    opened: { belly: 0.35, foot: [{ up: 0.3, into: 0.5 }, { up: 0.6, into: 0.84 }], shoulder: [{ up: 0.55, into: 0.2 }, { up: 0.7, into: 0.5 }, { up: 0.85, into: 0.85 }, { up: 0.95, into: 1 }], round: 0.25 },
    cylinder: { belly: 0.4, foot: [{ up: 0.3, into: 0.5 }, { up: 0.6, into: 0.84 }], shoulder: [{ up: 0.55, into: 0.25 }, { up: 0.7, into: 0.5 }, { up: 0.85, into: 0.8 }, { up: 0.95, into: 1 }], round: 0.25 },
    vessel: { belly: 0.42, foot: [{ up: 0.3, into: 0.5 }, { up: 0.6, into: 0.84 }], shoulder: [{ up: 0.6, into: 0.18 }, { up: 0.75, into: 0.58 }, { up: 0.87, into: 0.92 }, { up: 0.95, into: 1 }], round: 0.25 },
  };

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
  export const REFERENCE: Readonly<Record<Kind, Readonly<Record<Dimension, number>>>> = {
    mound: { baseDiameter: 0.09, bellyDiameter: 0.1, rimDiameter: 0.03, floorDiameter: 0.003, hollowDiameter: 0.003, mouthDiameter: 0.003, height: 0.072, floorThickness: 0.012, mass: 0.85 },
    opened: { baseDiameter: 0.09, bellyDiameter: 0.105, rimDiameter: 0.095, floorDiameter: 0.04, hollowDiameter: 0.045, mouthDiameter: 0.05, height: 0.065, floorThickness: 0.012, mass: 0.85 },
    cylinder: { baseDiameter: 0.09, bellyDiameter: 0.094, rimDiameter: 0.09, floorDiameter: 0.07, hollowDiameter: 0.074, mouthDiameter: 0.07, height: 0.155, floorThickness: 0.012, mass: 0.85 },
    vessel: { baseDiameter: 0.09, bellyDiameter: 0.15, rimDiameter: 0.11, floorDiameter: 0.074, hollowDiameter: 0.134, mouthDiameter: 0.094, height: 0.13, floorThickness: 0.012, mass: 0.85 },
  };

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
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareClayWorkpiecePart(params, REFERENCE, PROFILES);
  }
}
