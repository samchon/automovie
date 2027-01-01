import { RAKE_REFERENCE } from "../../../internal/templates/rake/RAKE_REFERENCE";
import { RAKE_COLORS } from "../../../internal/templates/rake/RAKE_COLORS";
import { RAKE_UNITS } from "../../../internal/templates/rake/RAKE_UNITS";
import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import { declareRakePart } from "../../../internal/templates/rake/declareRakePart";

/** Declares a garden rake or a hoe. */
export namespace AutoMovieArchetypeRake {
  /** The kinds. */
  export type Kind = "rake" | "hoe";

  /** Both kinds. */
  export const KINDS: readonly Kind[] = ["rake", "hoe"];

  /** The parts of each kind. */
  export interface IForm {
    name: string;
    head: "tines" | "blade";
  }

  /** The parts of each kind. */
  export const FORMS: Readonly<Record<Kind, IForm>> = {
    rake: { name: "a garden rake", head: "tines" },
    hoe: { name: "a hoe", head: "blade" },
  };

  /** The affordance ids. */
  export type Affordance = "face" | "grip";

  /** The author's measurements. */
  export type Dimension =
    | "length" | "width" | "headSize" | "reach" | "thickness" | "bladeHeight" | "handleDiameter" | "mass";

  /** The parts that have a color of their own. */
  export type Colored = "head" | "handle";

  /** The authored colors of a rake or hoe. */
  export const COLORS: Readonly<Record<Colored, string>> = RAKE_COLORS;

  /** Units of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = RAKE_UNITS;

  /** The names a caller may choose from. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference measurements for each kind, in metres and kilograms. */
  export const REFERENCE = RAKE_REFERENCE;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Kind, sizes, handle and mass of a rake or a hoe. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly kind?: Kind;
    readonly form?: IForm;
    readonly tines?: number;
    readonly tineGap?: number;
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /**
   * Declare a rake or a hoe standing on its head with the handle up `+Y`.
   *
   * @param params What differs from the reference tool of its kind.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareRakePart(params);
  }
}
