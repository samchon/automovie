import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import { MEDAL_BANDS } from "../../../internal/wearable-geometry/MEDAL_BANDS";
import { MEDAL_COLORS } from "../../../internal/wearable-geometry/MEDAL_COLORS";
import { MEDAL_REFERENCE } from "../../../internal/wearable-geometry/MEDAL_REFERENCE";
import { MEDAL_UNITS } from "../../../internal/wearable-geometry/MEDAL_UNITS";
import { createMedalArchetype } from "../../../internal/wearable-geometry/createMedalArchetype";
import { declareMedalPart } from "../../../internal/wearable-geometry/declareMedalPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs a medal hanging on a closed loop of ribbon. */
export namespace AutoMovieArchetypeMedal {
  /**
   * Build a medal hanging along `-Y` from the ribbon top at the origin.
   *
   * The ribbon is one closed loop that hangs flat, its two strands `slack`
   * apart, and the disc below it faces `+Z`. The `grip` pinches both strands
   * `holdHeight` above the disc. The `wear` socket faces `-Z` from the disc back
   * and rests on the chest; `nape` is the loop's inside at its top, which rests
   * on the back of the neck.
   *
   * With `sheet`, the measured bending of its cloth, the ribbon is limp and fast
   * only at the `seam` on the disc's rim, so the loop opens over a head. Without
   * it the ribbon keeps the hanging form.
   *
   * @param params Any size of the ribbon and the disc and the whole mass, each
   *   positive. A diameter, ribbon length or mass left out is drawn from its
   *   band, and every other size from the reference.
   * @param seed Numeric seed for omitted values. Without it an omitted banded
   *   value is reported.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeMedal.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeMedal.Affordance,
    AutoMovieArchetypeMedal.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createMedalArchetype(own, seed),
      detail,
      PROP_DETAILS.medal,
    );
  }

  /**
   * Pinch `grip` on the ribbon above the disc, rear disc `wear` socket, `nape`
   * inside the loop's top and `seam` where the ribbon is fast to the disc.
   */
  export type Affordance = "grip" | "wear" | "nape" | "seam";

  /**
   * The disc's diameter and the ribbon's hanging length from its top to the disc
   * in metres, and the assembled mass in kilograms.
   */
  export type MainDimension = "diameter" | "ribbon" | "mass";

  /**
   * The other sizes, metres:
   *
   * - `ribbonWidth`, `ribbonThickness`: the ribbon's own.
   * - `slack`: the widest opening between the two hanging strands.
   * - `thickness`: the disc's.
   * - `holdHeight`: from the disc's rim up to the pinch.
   */
  export type ShapeDimension =
    | "ribbonWidth"
    | "ribbonThickness"
    | "slack"
    | "thickness"
    | "holdHeight";

  /** Every dimension of a medal. */
  export type Dimension = MainDimension | ShapeDimension;

  /** The sizes in metres that an estimate fills where none is stated. */
  export type IReference = Readonly<Record<ShapeDimension, number>>;

  /** Units of the metric dimensions and the whole medal's mass. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = MEDAL_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `ribbon`: the ribbon.
   * - `disc`: the disc.
   */
  export type Colored = "ribbon" | "disc";

  /** The authored colors of a medal whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = MEDAL_COLORS;

  /** Source location, optional scene ID and any positive size or mass. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `medal`. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** What was measured of the ribbon's cloth; absent, the ribbon is stiff. */
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /**
   * Ribbon lengths and disc sizes in metres and whole masses in kilograms that a
   * seed draws from where the author states none.
   */
  export const BANDS: Readonly<Record<MainDimension, IAutoMovieModelBand>> =
    MEDAL_BANDS;

  /** The estimated ribbon, disc thickness and pinch of a medal that states none. */
  export const REFERENCE: IReference = MEDAL_REFERENCE;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a medal is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
    readonly kg?: number;
  }

  /** Declare a hanging medal on a closed ribbon loop with `grip`, `wear`, `nape` and `seam`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareMedalPart(params, REFERENCE);
  }
}
