import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { GROOMING_PROP_DRAW_BANDS } from "../../../internal/handheld-accessories/GROOMING_PROP_DRAW_BANDS";
import { GROOMING_PROP_DRAW_UNITS } from "../../../internal/handheld-accessories/GROOMING_PROP_DRAW_UNITS";
import type { GroomingPropDrawDimension } from "../../../internal/handheld-accessories/GroomingPropDrawDimension";
import { LIPSTICK_COLORS } from "../../../internal/handheld-accessories/LIPSTICK_COLORS";
import { LIPSTICK_DRESS } from "../../../internal/handheld-accessories/LIPSTICK_DRESS";
import { createLipstickArchetype } from "../../../internal/handheld-accessories/createLipstickArchetype";
import { drawBullet } from "../../../internal/handheld-accessories/drawBullet";
import { declareLipstickPart } from "../../../internal/table-prop-parts/declareLipstickPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs an exposed lipstick tip and a precision grip on its case. */
export namespace AutoMovieArchetypeLipstick {
  /**
   * Build a horizontal lipstick case with its exposed bullet facing `+Z`.
   *
   * The case starts at Z zero with the ring that turns the bullet. The bullet
   * extends beyond the measured case and its tip is the axial `face`; turning
   * `twist` through its travel draws it down into the case. A stated `capLength`
   * adds a cap over the bullet, which slides off by `cap`.
   *
   * Use `detail: "high"` to show the bullet's slanted face and the worked rims of ring,
   * case and cap.
   *
   * @param params Source and specimen measurements in metres, kilograms and degrees.
   * @param seed Optional stream for catalogue choices and tube length.
   * @returns The model declaration with grip and working contacts.
   */
  export function create(
    params: AutoMovieArchetypeLipstick.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLipstick.Affordance,
    GroomingPropDrawDimension
  > {
    const { detail, ...lipstick } = params;
    return dressModel(
      createLipstickArchetype(lipstick, seed),
      detail,
      LIPSTICK_DRESS,
      drawBullet,
    );
  }

  /**
   * The lipstick as a composable part, the reference one where the author states no other.
   *
   * It lies along `+Z` like that of {@link create}, on the ground instead of about its axis,
   * and has the same places and controls. `twistGrip` is the hold on its ring. Another one
   * weighs by plastic and wax unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareLipstickPart(params, REFERENCE);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from the reference lipstick, metres, each as {@link IParams} explains it. */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<"tipDiameter" | "caseLength" | "width" | "baseLength" | "capLength", PartMeasure>
      >
    > {
    /** How far the bullet stands out, and so how far the ring draws it in. */
    readonly exposure?: number;

    /** Degrees from the bullet out to the bullet in; one turn when absent. */
    readonly turn?: number;

    /** Share of the room round the bullet that the wall of case and cap takes; half when absent. */
    readonly wall?: number;

    /** Mass of the lipstick, kilograms. */
    readonly kg?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Precision `grip` across the case, axial `face` at the exposed bullet tip, the
   * ring `twist` that leads the slider `bullet`, and a stated cap's slider `cap`
   * with its hold `capGrip`.
   */
  export type Affordance =
    | "face"
    | "grip"
    | "twist"
    | "bullet"
    | "cap"
    | "capGrip";

  /**
   * Overall length and case diameter as `width` in metres. Mass is in
   * kilograms.
   */
  export type Dimension =
    | "mass"
    | "exposure"
    | "tipDiameter"
    | "caseLength"
    | "width"
    | "length"
    | "baseLength"
    | "bore"
    | "turn"
    | "capLength";

  /** What of a lipstick has a colour of its own. */
  export type Colored = keyof typeof LIPSTICK_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = LIPSTICK_COLORS;

  /** Measured inputs for the selected specimen. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    mass: number;
    exposure: number;
    tipDiameter: number;
    /** Length and diameter of the case; the cited lipstick's when absent. */
    caseLength?: number;
    width?: number;
    /** Length of the turning ring, less than the case; 0.35 of it when absent. */
    baseLength?: number;
    /** Degrees from the bullet out to the bullet in; one turn when absent. */
    turn?: number;
    /** Length of the cap, no less than the exposure; no cap when absent. */
    capLength?: number;
    /** Share of the room round the bullet that the wall of case and cap takes; half when absent. */
    wall?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Metres for lengths, kilograms for the mass and degrees for a turn. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    GROOMING_PROP_DRAW_UNITS;

  /** The published lipstick's case. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> =
    GROOMING_PROP_DRAW_BANDS.lipstick;

  /**
   * Reference specimen measurements in metres and kilograms, for display and
   * for callers without a measured lipstick.
   */
  export const REFERENCE: Readonly<
    Pick<IParams, "exposure" | "tipDiameter" | "mass">
  > = {
    exposure: 0.015,
    tipDiameter: 0.0126,
    mass: 0.02,
  };
}
