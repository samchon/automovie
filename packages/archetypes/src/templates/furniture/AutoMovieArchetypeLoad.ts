import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareLoadPart } from "../../internal/templates/load/declareLoadPart";

/** Constructs an open crate or a filled sack with paired end grips and a stacking surface. */
export namespace AutoMovieArchetypeLoad {
  /** The kinds of load. */
  export type Kind = "crate" | "sack";

  /** Load kinds accepted by the template. */
  export const KINDS: readonly Kind[] = ["crate", "sack"];

  /** Affordance ids. */
  export type Affordance = "leftGrip" | "rightGrip" | "top";

  /** Dimensions in metres and kilograms. */
  export type Dimension = "length" | "height" | "depth" | "mass" | "load";

  /** Metres for model extents and kilograms for the two masses. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m",
    height: "m",
    depth: "m",
    mass: "kg",
    load: "kg",
  };

  /** What a crate is made of, metres. */
  export interface ICrateBuild {
    wall: number;
    hole: { width: number; height: number; drop: number };
  }

  /** The stock crate build. */
  export const CRATE_BUILD: Readonly<ICrateBuild> = {
    wall: 0.012,
    hole: { width: 0.12, height: 0.035, drop: 0.03 },
  };

  /** The bands by kind, empty since the author measures every dimension. */
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = {
    crate: {},
    sack: {},
  };

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference measurements for each kind, in metres and kilograms. */
  export const REFERENCE = {
    crate: { length: 0.6, depth: 0.4, height: 0.28, mass: 2.5, load: 0 },
    sack: { length: 0.413, depth: 0.41, height: 0.15, mass: 25 },
  } as const;

  /** What a load part is made to. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<"length" | "height" | "depth", IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    readonly kind?: Kind;
    readonly mass?: number;
    readonly load?: number;
    readonly build?: Readonly<Partial<ICrateBuild>>;
    readonly edge?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly sag?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly color?: string;
    readonly squeeze?: IAutoMovieModelYieldSqueeze;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** Declare a crate or a sack as a part whose ports and sites carry the names of {@link Affordance}. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareLoadPart(params);
  }
}
