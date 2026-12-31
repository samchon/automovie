import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, IAutoMovieModelValue, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareFireRingPart } from "../../internal/templates/fireRing/declareFireRingPart";

/** A steel band that stands on the ground round a campfire. */
export namespace AutoMovieArchetypeFireRing {
  /** The kinds. */
  export type Kind = "campground";

  /** Every kind. */
  export const KINDS: readonly Kind[] = ["campground"];

  /** Where a ring's sizes come from. */
  export type Source = "published" | "specimen";

  /** The affordance ids. */
  export type Affordance = "edge" | "fire";

  /** The free dimensions, metres unless stated. */
  export type Dimension = "diameter" | "height" | "wall" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    diameter: "m", height: "m", wall: "m", mass: "kg",
  };

  /** The part that has a color of its own. */
  export type Colored = "wall";

  /** The authored colors of a ring. */
  export const COLORS: Readonly<Record<Colored, string>> = { wall: "#3a3a3a" };

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<Record<Kind, Readonly<Record<Dimension, IAutoMovieModelValue>>>> = {
    campground: {
      diameter: { value: 30 * 0.0254, unit: "m", source: { type: "document", title: "Belson 30 in fire ring", place: "diameter" } },
      height: { value: 8 * 0.0254, unit: "m", source: { type: "document", title: "Belson 30 in fire ring", place: "height" } },
      wall: { value: (3 / 16) * 0.0254, unit: "m", source: { type: "document", title: "Belson 30 in fire ring", place: "wall" } },
      mass: { value: 42 * 0.45359237, unit: "kg", source: { type: "document", title: "Belson 30 in fire ring", place: "mass" } },
    },
  };

  /** The names a caller may choose from. */
  export const CHOICES = { kind: KINDS } as const;

  /** The sizes of a ring that is one part, metres. */
  export interface IPartParams {
    readonly kind?: Kind;
    readonly diameter?: PartMeasure;
    readonly height?: PartMeasure;
    readonly wall?: PartMeasure;
    readonly plates?: number;
    readonly massKg?: PartMeasure;
    readonly material?: string;
    readonly color?: string;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Full parameters retained for callers that describe a specimen. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    kind: Kind;
    source?: Source;
    plates?: number;
    colors?: Readonly<Partial<Record<Colored, string>>>;
    id?: string;
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Full documented dimensions alias. */
  export type IFullDimension = Dimension | "plates";

  /**
   * Declare a fire ring that stands on its `base`.
   *
   * @param params The kind, the plates and the sizes.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareFireRingPart(params, BANDS, COLORS, UNITS);
  }
}
