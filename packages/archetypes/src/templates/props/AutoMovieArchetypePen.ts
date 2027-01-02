import { PEN_REFERENCE } from "../../internal/templates/props-equipment/table-prop-parts/PEN_REFERENCE";
import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { PEN_COLORS } from "../../internal/templates/props-equipment/handheld-accessories/PEN_COLORS";
import { STATIONERY_DRAW_UNITS } from "../../internal/templates/props-equipment/handheld-accessories/STATIONERY_DRAW_UNITS";
import { declarePenPart } from "../../internal/templates/props-equipment/table-prop-parts/declarePenPart";

/** Constructs a pen with a precision grasp, an axial tip and an optional click button. */
export namespace AutoMovieArchetypePen {

  /**
   * The pen as a composable part, the reference pen where the author states no other.
   *
   * It lies along `+Z` like that of {@link create}, on the ground instead of about its axis,
   * and has the same places and control. Another pen weighs by a filled barrel unless `kg`
   * states it.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declarePenPart(params);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from the reference pen, metres. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass"> | keyof IPoint, PartMeasure>>
    > {
    /** The click button of a retractable pen. Absent, the pen has none. */
    readonly clickButton?: Readonly<Record<keyof IClickButton, PartMeasure>>;

    /** Mass of the pen, kilograms. */
    readonly kg?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Precision `grip` on the barrel and axial `face` at the `+Z` writing tip. A
   * pen with a click button adds `clickButton` at the `-Z` end, pressed toward
   * `+Z`, and `clickButtonPad`, the button's end face that moves with it.
   */
  export type Affordance = "clickButton" | "clickButtonPad" | "face" | "grip";

  /**
   * Length along Z from the base to the writing tip and barrel diameter as
   * `thickness`, in metres. Mass is in kilograms.
   */
  export type Dimension = "length" | "mass" | "thickness";

  /** What of a pen has a colour of its own. */
  export type Colored = keyof typeof PEN_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = PEN_COLORS;

  /** The pen's point and the hold behind it, metres. */
  export interface IPoint {
    /** Length over which the barrel narrows to the tip, less than `pinch`. */
    pointLength: number;

    /** Diameter of the writing tip. */
    tipDiameter: number;

    /** Distance of the `grip` behind the writing tip. */
    pinch: number;
  }

  /** The button that clicks a retractable pen, released. Metres. */
  export interface IClickButton {
    /** Length that stands out of the barrel, beyond the barrel's own `length`. */
    length: number;

    /** Diameter, less than the barrel's. */
    diameter: number;

    /** Distance a full press moves it into the barrel, at most its `length`. */
    travel: number;
  }

  /** Measurements for one physical specimen; an authored point fills its own. */
  export interface IParams
    extends
      Record<Dimension, number>,
      Partial<IPoint>,
      Readonly<Partial<Record<"detail", "low" | "high">>> {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `stationery`. */
    id?: string;

    /** The click button of a retractable pen. Absent, the pen has none. */
    clickButton?: IClickButton;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The unit of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    STATIONERY_DRAW_UNITS;

  /**
   * Reference specimen measurements in metres and kilograms, for display and
   * for callers without a measured pen.
   */
  export const REFERENCE: Readonly<Record<Dimension, number>> = PEN_REFERENCE;
}
