import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareSuspensionTrainerPart } from "../../internal/gym-parts/declareSuspensionTrainerPart";
import { STRENGTH_COLORS } from "../../internal/strength-equipment/STRENGTH_COLORS";
import { STRENGTH_DRESSES } from "../../internal/strength-equipment/STRENGTH_DRESSES";
import { SUSPENSION_TRAINER_UNITS } from "../../internal/strength-equipment/SUSPENSION_TRAINER_UNITS";
import { createSuspensionTrainer } from "../../internal/strength-equipment/createSuspensionTrainer";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Two straps with handles and foot loops, hung from one place overhead. */
export namespace AutoMovieArchetypeSuspensionTrainer {
  /**
   * Declares one suspension trainer hanging straight down over the origin.
   *
   * `hang` goes on a bar, a beam or a door. Each strap turns any way about the
   * loop where the two meet, so a body leans, rows, presses or planks from it.
   * The strap keeps its length. A hand nearer to the loop leaves it slack by the
   * joint `leftSlack` or `rightSlack`.
   *
   * Use `detail: "high"` for grooved grips with plugged ends.
   *
   * @param params The trainer's own measures.
   * @param seed Optional seed recorded with these inputs.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeSuspensionTrainer.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSuspensionTrainer.Affordance,
    AutoMovieArchetypeSuspensionTrainer.Dimension
  > {
    const { detail, ...trainer } = params;
    return dressModel(
      createSuspensionTrainer(trainer, seed),
      detail,
      STRENGTH_DRESSES.suspensionTrainer,
    );
  }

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
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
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
