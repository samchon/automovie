import type {
  AutoMovieModelMaterial,
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLine,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { NECKLACE_BANDS } from "../../../internal/handheld-accessories/NECKLACE_BANDS";
import { NECKLACE_CLASP } from "../../../internal/handheld-accessories/NECKLACE_CLASP";
import { NECKLACE_DRESS } from "../../../internal/handheld-accessories/NECKLACE_DRESS";
import { NECKLACE_FORMS } from "../../../internal/handheld-accessories/NECKLACE_FORMS";
import { NECKLACE_SIZES } from "../../../internal/handheld-accessories/NECKLACE_SIZES";
import { NECKLACE_UNITS } from "../../../internal/handheld-accessories/NECKLACE_UNITS";
import { createNecklaceArchetype } from "../../../internal/handheld-accessories/createNecklaceArchetype";
import { declareNecklacePart } from "../../../internal/handheld-accessories/declareNecklacePart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/**
 * Constructs a closed chain or ribbon loop with an inside aperture and paired
 * grips. A chain has a clasp at its back.
 */
export namespace AutoMovieArchetypeNecklace {
  /**
   * Build an elliptical necklace lying in model XZ with its back at the
   * origin and its pendant toward `+Z`. With its `matter` it hangs from there.
   *
   * The drawn length and breadth set the nominal ellipse. Twenty-four straight
   * pieces approximate that centreline. A short, wide chain uses a shallower
   * front-to-back axis to retain both measurements. A measurement the author
   * states takes the place of the published range.
   *
   * Use `detail: "high"` to show the pendant's raised rim and the swelled clasp.
   *
   * @param params Source location, chain or ribbon, optional scene ID and
   *   measurements of that kind.
   * @param seed Numeric seed for omitted measurements.
   * @returns The necklace declaration. The default ID is `necklace` for chain
   *   and `neckMedal` for ribbon.
   */
  export function create(
    params: AutoMovieArchetypeNecklace.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<AutoMovieArchetypeNecklace.Affordance> {
    const { detail, ...necklace } = params;
    return dressModel(
      createNecklaceArchetype(necklace, seed),
      detail,
      NECKLACE_DRESS,
    );
  }

  /**
   * The kinds:
   *
   * - `chain`: a chain with a small pendant.
   * - `ribbon`: a ribbon with a medal disc.
   */
  export type Kind = "chain" | "ribbon";

  /** Both admitted closed-loop kinds. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    chain: true,
    ribbon: true,
  });

  /** What each kind is built of where its author says nothing. */
  export const FORMS: Readonly<Record<Kind, Readonly<IForm>>> = NECKLACE_FORMS;

  /** What a loop is made of and whether it opens. */
  export interface IForm {
    /** What the model is called. */
    name: string;

    /**
     * What it opens by at the back, `claspLength` long, such as {@link CLASP};
     * `null` for a loop that does not open.
     */
    clasp: Readonly<IClasp> | null;

    /** What it is made of. */
    material: AutoMovieModelMaterial;

    /** The colour of the loop and its clasp, as `#rrggbb`. */
    color: string;

    /** The colour of the pendant, as `#rrggbb`. */
    pendant: string;
  }

  /** What has a color of its own: the `loop` with its clasp and the `pendant`. */
  export type Colored = "loop" | "pendant";

  /** The shape of a clasp, in shares of its length. */
  export interface IClasp {
    /** The body's radius; the gate lies on it. */
    body: number;

    /** The gate's radius. */
    gate: number;

    /** Where the gate hinges along the body, from its middle toward `+X`. */
    hinge: number;

    /** Where the gate ends, measured likewise. */
    tip: number;

    /** How far the gate swings open, degrees. */
    opening: number;
  }

  /**
   * Rear `wear` and pendant `face` sockets, inner `mouth`, and opposed
   * `leftGrip` and `rightGrip` along the loop. `clasp` is the gate of one, at the
   * back, a hinge about `+Z` that swings its free end up to open.
   */
  export type Affordance =
    | "wear"
    | "face"
    | "mouth"
    | "leftGrip"
    | "rightGrip"
    | "clasp";

  /**
   * Nominal loop perimeter, centreline breadth and disc diameter in metres.
   * Mass is in kilograms.
   */
  export type MeasuredDimension = "length" | "breadth" | "disc" | "mass";

  /**
   * The measured dimensions, the radius of the `thread`, the degrees from the
   * back centre to each `hold`, the pendant's `discThickness` and the
   * `claspLength` of a loop with a clasp. The compiler finds the loop's half-axes `semiBreadth` and `semiDepth`.
   */
  export type Dimension =
    | MeasuredDimension
    | "thread"
    | "hold"
    | "claspLength"
    | "discThickness"
    | "semiBreadth"
    | "semiDepth";

  /** The estimated clasp of a chain. */
  export const CLASP: Readonly<IClasp> = NECKLACE_CLASP;

  /** The estimated sizes each kind takes where its author states none. */
  export const SIZES: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = NECKLACE_SIZES;

  /** Units for the saved loop perimeter, breadth, disc diameter and mass. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = NECKLACE_UNITS;

  /**
   * Source location, chain or ribbon kind, scene ID and applicable
   * finite band measurements.
   */
  export interface IParams
    extends
      Partial<Record<Exclude<Dimension, "semiBreadth" | "semiDepth">, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Authoring source location. */
    location?: IAutoMovieCompilerLocation;

    /** Selects the chain or ribbon bands. */
    kind: Kind;

    /**
     * Scene object ID, defaulting to `necklace` for chain or `neckMedal` for
     * ribbon.
     */
    id?: string;

    /** What differs from the kind's build in {@link FORMS}. */
    form?: Readonly<Partial<IForm>>;

    /** What differs from the colors of its form, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** What was measured of the chain's or ribbon's cross section; stiff when absent. */
    matter?: IAutoMovieModelLine.IMatter;
  }

  /** Per-kind bands for the nominal perimeter, breadth, disc diameter and mass. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Record<MeasuredDimension, IAutoMovieModelBand | IAutoMovieModelValue>>>
  > = NECKLACE_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** A size of a part in metres or degrees, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a necklace is made of as a part. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass" | "semiBreadth" | "semiDepth">, PartMeasure>>
    > {
    readonly kind?: Kind;
    readonly form?: Readonly<Partial<IForm>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly matter?: IAutoMovieModelLine.IMatter;
    readonly kg?: number;
  }

  /** Declare a chain or ribbon necklace lying in XZ with clasp, pendant and grip sites. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareNecklacePart(params, BANDS);
  }
}
