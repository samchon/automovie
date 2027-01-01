import { SCENIC_STANDARD_KINDS } from "../../internal/templates/props-equipment/hand-prop-parts/SCENIC_STANDARD_KINDS";
import { SCENIC_STANDARD_REFERENCE } from "../../internal/templates/props-equipment/hand-prop-parts/SCENIC_STANDARD_REFERENCE";
import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, IAutoMovieModelYieldSheet, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareScenicStandardPart } from "../../internal/templates/props-equipment/hand-prop-parts/declareScenicStandardPart";
import { SCENIC_STANDARD_COLORS } from "../../internal/templates/props-equipment/handheld-accessories/SCENIC_STANDARD_COLORS";
import { SCENIC_STANDARD_UNITS } from "../../internal/templates/props-equipment/handheld-accessories/SCENIC_STANDARD_UNITS";

/** Declares a standard on a staff, with a banner or a round sign. */
export namespace AutoMovieArchetypeScenicStandard {

  /* Author controls for a carried scenic standard. */
  /**
   * The head's silhouette:
   *
   * - `banner`: a textile-shaped panel.
   * - `roundel`: a circular emblem.
   */
  export type Kind = "banner" | "roundel";

  /** The recognized silhouette choices. */
  export const KINDS: readonly Kind[] = SCENIC_STANDARD_KINDS;

  /**
   * The affordance ids. The staff stands up `+Y` from its foot at the origin:
   *
   * - `grip`: the clear shaft below the head, a handle the carrying hands hold
   *   anywhere along it in a power grip round the `shaftDiameter`. Its frame
   *   sits on the axis at the run's middle, with `+X` up the shaft and `+Y`
   *   toward `-Z`; any turn about it is the same grasp.
   * - `face`: the head's front at its centre, ahead of the staff, a surface whose
   *   `+Y` points out along `+Z`, read with model `+Y` up. It spans the
   *   `headSpan` square, so on a roundel its corners lie outside the disc.
   * - `seam`: a banner's upper edge on its crossbar, as wide as the head.
   */
  export type Affordance = "grip" | "face" | "seam";

  /**
   * The dimensions the author states: the overall shaft height, diameter, head
   * width, head depth and model mass.
   */
  export type StatedDimension =
    | "length"
    | "shaftDiameter"
    | "headSpan"
    | "faceDepth"
    | "mass";

  /**
   * Every dimension; `headEnd`, the head's lower edge below the staff's top, is
   * found by the compiler, and `crossbarDiameter` is a banner's.
   */
  export type Dimension = StatedDimension | "headEnd" | "crossbarDiameter";

  /** Each dimension uses metres or kilograms. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SCENIC_STANDARD_UNITS;

  /** No measured population range is available for these props. */
  export const BANDS = {} as const;

  /** What of a standard has a colour of its own; without one, its staff looks like wood. */
  export type Colored = "panel" | "staff";

  /** The authored colours of each kind, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Kind, Readonly<Record<Exclude<Colored, "staff">, string>>>> =
    SCENIC_STANDARD_COLORS;

  /** One built standard. */
  export type IParams = IBannerParams | IRoundelParams;

  /** What every standard states. */
  export interface IStandardParams
    extends Record<StatedDimension, number>, Readonly<Partial<Record<"detail", "low" | "high">>> {
    location?: IAutoMovieCompilerLocation;

    /** Scene-unique id. */
    id?: string;

    /** The staff's colour and what differs from the kind's {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** A standard with a banner. */
  export interface IBannerParams extends IStandardParams {
    /** The principal outline. */
    kind: "banner";

    /** Thickness of the crossbar, no more than the staff's; as thick when absent. */
    crossbarDiameter?: number;

    /** What was measured of the banner's cloth; absent, the panel is stiff. */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /** A standard with a round sign. */
  export interface IRoundelParams extends IStandardParams {
    /** The principal outline. */
    kind: "roundel";
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /**
   * Reference specimen measurements in metres and kilograms, for display and
   * for callers without a measured scenic standard.
   */
  export const REFERENCE: Readonly<Record<StatedDimension, number>> = SCENIC_STANDARD_REFERENCE;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Shared part inputs for a processional standard. */
  export interface IPartBase
    extends Readonly<Partial<Record<Exclude<StatedDimension, "mass">, PartMeasure>>> {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass of the complete standard, kilograms. */
    readonly kg?: number;
  }

  /** Banner or roundel part parameters. */
  export type IPartParams =
    | (IPartBase & {
        readonly kind?: "banner";
        readonly crossbarDiameter?: PartMeasure;
        readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
      })
    | (IPartBase & {
        readonly kind: "roundel";
      });

  /**
   * Declare a processional standard standing on the origin with `grip`, `face`, and `seam` for a banner.
   *
   * @param params The kind and what differs from {@link REFERENCE}.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareScenicStandardPart(params);
  }
}
