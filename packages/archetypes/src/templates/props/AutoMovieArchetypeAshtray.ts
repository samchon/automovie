import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeMatter } from "../../primitives/physics/AutoMovieArchetypeMatter";
import { declareAshtrayPart } from "../../internal/templates/ashtray/declareAshtrayPart";

/** Constructs a notched glass ashtray with a supported inner floor. */
export namespace AutoMovieArchetypeAshtray {
  /** Recorded glass ashtray labels. */
  export type Model = "nachtmann" | "harris";

  /** Measured outside dimensions and mass. */
  export type Dimension = "diameter" | "height" | "mass";

  /** Public upward edge, supported inside and downward body grip sites. */
  export type Affordance = "body" | "inside" | "edge" | `rest-${number}`;

  /** Optional compiler location and scene id. */
  export interface IParams {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    sizes?: "published" | "specimen";
    model?: Model;
    diameter?: number;
    height?: number;
    mass?: number;
    build?: Partial<IBuild>;
    colors?: Readonly<Partial<Record<"body", string>>>;
  }

  /** Names a caller may choose from. */
  export const CHOICES = { model: ["nachtmann", "harris"] as const } as const;

  /** What an ashtray is made to, metres unless stated. */
  export interface IBuild {
    wall: number;
    floor: number;
    foot: number;
    roughness: number;
    material: "ceramic" | "glass";
    notches: { count: number; turn: number; depth: number };
  }

  /** Default ashtray build. */
  export const BUILD: Readonly<IBuild> = {
    wall: 0.005,
    floor: 0.005,
    foot: 1,
    roughness: 0.12,
    material: "glass",
    notches: { count: 4, turn: 12, depth: 0.25 },
  };

  /** Default colour. */
  export const COLORS: Readonly<Record<"body", string>> = { body: "#8fa3ad" };

  /** Units of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    diameter: "m", height: "m", mass: "kg",
  };

  /** Recorded sizes and masses. */
  export const MODELS: Readonly<Record<Model, Readonly<Record<Dimension, number>>>> = {
    nachtmann: { diameter: 0.1, height: 0.03, mass: 0.258 },
    harris: { diameter: 0.168, height: 0.035, mass: 1.7 },
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Model, sizes, matter and mass of an ashtray. */
  export interface IPartParams {
    readonly model?: Model;
    readonly diameter?: PartMeasure;
    readonly height?: PartMeasure;
    readonly wall?: PartMeasure;
    readonly notches?: Readonly<Partial<{ count: number; turn: number; depth: number }>>;
    readonly matter?: AutoMovieArchetypeMatter.Kind;
    readonly kg?: number;
    readonly color?: string;
  }

  /** Declare an ashtray standing on the origin. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareAshtrayPart(params, MODELS, BUILD, COLORS);
  }
}
