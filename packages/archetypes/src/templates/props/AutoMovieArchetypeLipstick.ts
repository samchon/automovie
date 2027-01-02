import { LIPSTICK_REFERENCE } from "../../internal/templates/props-equipment/table-prop-parts/LIPSTICK_REFERENCE";
import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMovieModelValue, IAutoMoviePartAssembly } from "@automovie/interface";
import { GROOMING_PROP_DRAW_BANDS } from "../../internal/templates/props-equipment/handheld-accessories/GROOMING_PROP_DRAW_BANDS";
import { GROOMING_PROP_DRAW_UNITS } from "../../internal/templates/props-equipment/handheld-accessories/GROOMING_PROP_DRAW_UNITS";
import { LIPSTICK_COLORS } from "../../internal/templates/props-equipment/handheld-accessories/LIPSTICK_COLORS";
import { declareLipstickPart } from "../../internal/templates/props-equipment/table-prop-parts/declareLipstickPart";

/** Constructs an exposed lipstick tip and a precision grip on its case. */
export namespace AutoMovieArchetypeLipstick {

  /**
   * The lipstick as a composable part, the reference one where the author states no other.
   *
   * It lies along `+Z` like that of {@link create}, on the ground instead of about its axis,
   * and has the same places and controls. `twistGrip` is the hold on its ring. Another one
   * weighs by plastic and wax unless `kg` states it.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareLipstickPart(params);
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
  export interface IParams extends Readonly<Partial<Record<"detail", "low" | "high">>> {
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
  > = LIPSTICK_REFERENCE;
}
