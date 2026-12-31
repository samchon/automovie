import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMoviePartAssembly } from "@automovie/interface";
import type { PartMeasure } from "../../internal/templates/gym-apparatus/animal-parts/PartMeasure";
import { declareSuspensionTrainerPart } from "../../internal/templates/gym-apparatus/gym-parts/declareSuspensionTrainerPart";
import { STRENGTH_COLORS } from "../../internal/templates/gym-apparatus/strength-equipment/STRENGTH_COLORS";
import { SUSPENSION_TRAINER_UNITS } from "../../internal/templates/gym-apparatus/strength-equipment/SUSPENSION_TRAINER_UNITS";

/** Two straps with handles and foot loops, hung from one place overhead. */
export namespace AutoMovieArchetypeSuspensionTrainer {

  /**
   * The affordance ids, the left ones at `+X`:
   *
   * - `hang`: the top of the loop, which goes on what bears the trainer.
   * - `leftSwing`, `rightSwing`: the turn of each strap about the vertical through
   *   the loop, degrees, positive counterclockwise from above.
   * - `leftAim`, `rightAim`: the lift of each strap from hanging, degrees, positive
   *   toward `-Z`.
   * - `leftTwist`, `rightTwist`: the turn of each handle under its strap, degrees.
   * - `leftSlack`, `rightSlack`: how much nearer to the loop a handle is than its
   *   strap allows, metres.
   * - `leftGrip`, `rightGrip`: the handles.
   * - `leftCradle`, `rightCradle`: the loop under each handle for a foot.
   */
  export type Affordance =
    | "hang"
    | "leftSwing" | "leftAim" | "leftTwist" | "leftSlack" | "leftGrip" | "leftCradle"
    | "rightSwing" | "rightAim" | "rightTwist" | "rightSlack" | "rightGrip" | "rightCradle";

  /**
   * Every dimension, described at the parameters. The last four follow from the
   * others: half the spread, the loop's height over the yoke, the strap's length
   * and how far a handle can come up.
   */
  export type Dimension =
    | "height" | "anchor" | "length" | "spread" | "webbing" | "thickness" | "yoke"
    | "handleLength" | "handleDiameter" | "cradle" | "mass"
    | "halfSpread" | "drop" | "strap" | "gather";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SUSPENSION_TRAINER_UNITS;

  /** Every size is the author's, so no dimension has a band. */
  export const BANDS = {} as const;

  /**
   * The parts that have a color of their own:
   *
   * - `straps`, `handles`: each its own.
   */
  export type Colored = "handles" | "straps";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = STRENGTH_COLORS.suspensionTrainer;

  /** One trainer. Lengths are in metres. */
  export interface IParams {
    readonly detail?: "low" | "high";
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    readonly location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `suspensionTrainer` when absent. */
    id?: string;

    /** From the floor to what the trainer hangs from. */
    height: number;

    /** From there down to the loop where the two straps meet. */
    anchor: number;

    /** From that loop down to the handles' axis: what the buckles set. */
    length: number;

    /** Between the middles of the two hanging handles. */
    spread: number;

    /** Breadth of the webbing. */
    webbing: number;

    /** Thickness of the webbing; an estimated 2.5 mm when absent. */
    thickness?: number;

    /** From where a strap parts in two down to the handle's axis. */
    yoke: number;

    /** Length of a handle. */
    handleLength: number;

    /** Diameter of a handle. */
    handleDiameter: number;

    /** From the handle's axis down to its foot loop. */
    cradle: number;

    /** The whole trainer, kilograms. */
    mass: number;
  }

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    height: 2.4,
    anchor: 0.25,
    length: 1.2,
    spread: 0.3,
    webbing: 0.03,
    yoke: 0.12,
    handleLength: 0.135,
    handleDiameter: 0.032,
    cradle: 0.16,
    mass: 1,
  } as const;

  /** A suspension trainer as one part, metres and kilograms. */
  export interface IPartParams {
    readonly height?: PartMeasure;
    readonly anchor?: PartMeasure;
    readonly length?: PartMeasure;
    readonly spread?: PartMeasure;
    readonly webbing?: PartMeasure;
    readonly thickness?: PartMeasure;
    readonly yoke?: PartMeasure;
    readonly handleLength?: PartMeasure;
    readonly handleDiameter?: PartMeasure;
    readonly cradle?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a suspension trainer hanging from `hang` over the origin.
   *
   * Exposes `hang`, `leftGrip`, `rightGrip`, `leftCradle`, `rightCradle`, and swivel/slack joints.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareSuspensionTrainerPart(params);
  }
}
