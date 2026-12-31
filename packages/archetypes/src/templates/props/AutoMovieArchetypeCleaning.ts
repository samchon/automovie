import type {
  AutoMovieModelMaterial,
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMovieModelYieldSheet,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareCleaningPart } from "../../internal/templates/cleaning/declareCleaningPart";

/** A cloth folded flat or a sponge, with a grip above and a wiping face below. */
export namespace AutoMovieArchetypeCleaning {
  /** The kinds: `cloth` is folded in four and `sponge` is a kitchen sponge. */
  export type Kind = "cloth" | "sponge";

  /** Every kind. */
  export const KINDS: readonly Kind[] = ["cloth", "sponge"];

  /** What each kind is built of where its author says nothing. */
  export interface IForm {
    material: AutoMovieModelMaterial;
    color: string;
  }

  /** The default material and colour of each kind. */
  export const FORMS: Readonly<Record<Kind, Readonly<IForm>>> = {
    cloth: { material: "fabric", color: "#4f86c6" },
    sponge: { material: "foam", color: "#f2d24b" },
  };

  /** The public sites: `grip` above and `face`, the underside that wipes. */
  export type Affordance = "grip" | "face";

  /** The free dimensions, metres unless `mass` in kilograms. */
  export type Dimension = "width" | "length" | "thickness" | "mass";

  /** The unit of each free dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    width: "m",
    length: "m",
    thickness: "m",
    mass: "kg",
  };

  /** Parameter form for the legacy create-style callers, retained without a compiler draw. */
  export interface IBase extends Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    form?: Readonly<Partial<IForm>>;
    color?: string;
    id?: string;
  }

  /** A folded cloth. */
  export interface ICloth extends IBase {
    kind: "cloth";
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /** A sponge. */
  export interface ISponge extends IBase {
    kind: "sponge";
    squeeze?: IAutoMovieModelYieldSqueeze;
  }

  /** Create-style parameter union retained as a public type. */
  export type IParams = ICloth | ISponge;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = {
    cloth: {
      width: { minimum: 0.15875, maximum: 0.16, unit: "m", source: { type: "estimate", reason: "folded in four" } },
      length: { minimum: 0.15875, maximum: 0.16, unit: "m", source: { type: "estimate", reason: "folded in four" } },
      thickness: { value: 0.012, unit: "m", source: { type: "estimate", reason: "four layers" } },
      mass: { value: 0.019, unit: "kg", source: { type: "estimate", reason: "a folded household cloth" } },
    },
    sponge: {
      width: { value: 0.06604, unit: "m", source: { type: "estimate", reason: "a kitchen sponge" } },
      length: { value: 0.11176, unit: "m", source: { type: "estimate", reason: "a kitchen sponge" } },
      thickness: { minimum: 0.01524, maximum: 0.01778, unit: "m", source: { type: "estimate", reason: "a dry kitchen sponge" } },
    },
  };

  /** The names a caller may choose from. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference measurements for display and for callers without a weighed sponge. */
  export const REFERENCE: Readonly<{
    cloth: Readonly<Record<string, never>>;
    sponge: Readonly<Record<"mass", number>>;
  }> = {
    cloth: {},
    sponge: { mass: 0.012 },
  };

  /** The sizes and masses where a part states none, metres and kilograms. */
  export const SIZES: Readonly<Record<Kind, Readonly<Record<Dimension, number>>>> = {
    cloth: { width: 0.16, length: 0.16, thickness: 0.012, mass: 0.019 },
    sponge: { width: 2.6 * 0.0254, length: 4.4 * 0.0254, thickness: 0.65 * 0.0254, mass: 0.012 },
  };

  /** Kind, sizes and mass of a thing that wipes. */
  export type IPartParams = IPartSizes & (
    | { readonly kind?: "cloth"; readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source"> }
    | { readonly kind: "sponge"; readonly squeeze?: IAutoMovieModelYieldSqueeze }
  );

  /** Unloaded dimensions of the folded cloth or sponge. */
  export interface IPartSizes {
    /** Its size along `X`, metres. */
    readonly width?: PartMeasure;
    /** Its size along `Z`, metres. */
    readonly length?: PartMeasure;
    /** Its height as it lies, metres. */
    readonly thickness?: PartMeasure;
    /** Mass, kilograms. Absent, stated sizes weigh by their matter. */
    readonly kg?: number;
    /** Its colour, as `#rrggbb`. */
    readonly color?: string;
  }

  /**
   * Declare a folded cloth or a sponge lying on the origin.
   *
   * It has `grip` on its upper side and `face`, its underside, which wipes.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCleaningPart(params, SIZES);
  }
}
