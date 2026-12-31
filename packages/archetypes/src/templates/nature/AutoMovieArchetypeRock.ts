import type { AutoMovieModelMaterial, AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareRockPart } from "../../internal/templates/rock/declareRockPart";

/** A cobble that one hand holds, or a boulder to sit on and hide behind. */
export namespace AutoMovieArchetypeRock {
  /** The kinds. */
  export type Kind = "cobble" | "boulder";

  /** The drawn forms. */
  export type Form = "ball" | "irregular";

  /** The affordance ids. */
  export type Affordance = "grip" | "top" | "side";

  /** The free dimensions. */
  export type Dimension = "diameter" | "gravity";

  /** Where the stone's dimensions come from. */
  export type Source = "published" | "specimen";

  /** The color of a stone that names none. */
  export const COLOR: string = "#5c5852";

  /** The parameters. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    kind: Kind;
    id?: string;
    source?: Source;
    color?: string;
    ground?: AutoMovieModelMaterial;
    form?: Form;
    outline?: string;
    height?: number;
    breadth?: number;
    corners?: number;
  }

  /** Every kind. */
  export const KINDS: readonly Kind[] = ["cobble", "boulder"];

  /** Every form. */
  export const FORMS: readonly Form[] = ["ball", "irregular"];

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    diameter: "m", gravity: "",
  };

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<Record<Kind, Readonly<Record<Dimension, IAutoMovieModelBand>>>> = {
    cobble: {
      diameter: { minimum: 0.064, maximum: 0.256, unit: "m", source: { type: "estimate", reason: "Udden-Wentworth cobble size class." } },
      gravity: { minimum: 2.6, maximum: 2.72, unit: "", source: { type: "estimate", reason: "Granite specific gravity." } },
    },
    boulder: {
      diameter: { minimum: 0.256, maximum: 1.024, unit: "m", source: { type: "estimate", reason: "Udden-Wentworth boulder size class." } },
      gravity: { minimum: 2.6, maximum: 2.72, unit: "", source: { type: "estimate", reason: "Granite specific gravity." } },
    },
  };

  /** The names a caller may choose from. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference form and outline for the irregular stone. */
  export const REFERENCE = { form: "irregular", outline: "0000000000000001" } as const;

  /** The sizes of a stone that is one part, metres. */
  export interface IPartParams {
    readonly kind?: Kind;
    readonly form?: Form;
    readonly outline?: string;
    readonly corners?: number;
    readonly diameter?: PartMeasure;
    readonly height?: PartMeasure;
    readonly breadth?: PartMeasure;
    readonly densityKgPerM3?: PartMeasure;
    readonly material?: string;
    readonly color?: string;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /**
   * Declare a stone as one part that stands on its `base`.
   *
   * @param params The kind, the form and the sizes.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareRockPart(params, BANDS, COLOR, UNITS);
  }
}
