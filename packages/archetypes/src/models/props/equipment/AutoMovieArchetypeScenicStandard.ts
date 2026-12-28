import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { ROUND_DRESSES } from "../../../internal/detail-forms/ROUND_DRESSES";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareScenicStandardPart } from "../../../internal/hand-prop-parts/declareScenicStandardPart";
import { SCENIC_POLE_DRESS } from "../../../internal/handheld-accessories/SCENIC_POLE_DRESS";
import { SCENIC_STANDARD_COLORS } from "../../../internal/handheld-accessories/SCENIC_STANDARD_COLORS";
import { SCENIC_STANDARD_UNITS } from "../../../internal/handheld-accessories/SCENIC_STANDARD_UNITS";
import { createScenicStandardArchetype } from "../../../internal/handheld-accessories/createScenicStandardArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a standard on a staff, with a banner or a round sign. */
export namespace AutoMovieArchetypeScenicStandard {
  /**
   * A carried processional standard with a banner panel or a round sign. The
   * staff starts at local ground and points up. The scene can mount a hand on
   * `grip` along the exposed shaft and use `face` as a framing point. A roundel
   * is a stiff plate. A banner hangs limp from its crossbar where the author
   * measured its cloth, and is a stiff panel otherwise. The head is mounted
   * ahead of the staff, its back on the staff's front. `face` spans the head's
   * `headSpan` square on its front, read with model `+Y` up; on a roundel the
   * square's corners lie outside the disc, so content placed there overhangs
   * it.
   *
   * Use `detail: "high"` to show the staff's ferrule and finial, the crossbar's ball ends
   * and the raised rim of a roundel.
   *
   * @param params The set measurements, installed mass and source.
   * @param seed Optional seed recorded with the fixed inputs.
   * @returns A declaration for the model compiler.
   */
  export function create(
    params: AutoMovieArchetypeScenicStandard.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeScenicStandard.Affordance,
    AutoMovieArchetypeScenicStandard.Dimension
  > {
    const { detail, ...standard } = params;
    return dressModel(createScenicStandardArchetype(standard, seed), detail, [
      ...SCENIC_POLE_DRESS,
      ...(params.kind === "roundel" ? [[/^panel$/, ROUND_DRESSES.rimmedDisc] as const] : []),
    ]);
  }

  /* Author controls for a carried scenic standard. */
  /**
   * The head's silhouette:
   *
   * - `banner`: a textile-shaped panel.
   * - `roundel`: a circular emblem.
   */
  export type Kind = "banner" | "roundel";

  /** The recognized silhouette choices. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    banner: true,
    roundel: true,
  });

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
    extends Record<StatedDimension, number>, AutoMovieArchetypeDetail.IOptions {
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
  export const REFERENCE: Readonly<Record<StatedDimension, number>> = {
    length: 1.7,
    shaftDiameter: 0.036,
    headSpan: 0.53,
    faceDepth: 0.016,
    mass: 1.1,
  };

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
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareScenicStandardPart(params, REFERENCE);
  }
}
