import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLine,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareBattleRopePart } from "../../internal/gym-parts/declareBattleRopePart";
import { BATTLE_ROPE_UNITS } from "../../internal/strength-equipment/BATTLE_ROPE_UNITS";
import { STRENGTH_COLORS } from "../../internal/strength-equipment/STRENGTH_COLORS";
import { STRENGTH_DRESSES } from "../../internal/strength-equipment/STRENGTH_DRESSES";
import { createBattleRope } from "../../internal/strength-equipment/createBattleRope";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** A heavy rope round an anchor, whose two ends are whipped by the hands. */
export namespace AutoMovieArchetypeBattleRope {
  /**
   * Declares one rope with its anchor on the origin line and its halves lying on
   * the floor toward `-Z`.
   *
   * The user stands behind the handles at `-Z` and faces `+Z`. Each handle goes
   * anywhere its half of the rope reaches: three hinges turn the half about the
   * anchor, and `leftDraw` or `rightDraw` brings the handle nearer or farther.
   *
   * Use `detail: "high"` for grooved grips with plugged ends and a binding at the anchor.
   *
   * @param params The rope's own measures and how it is laid.
   * @param seed Optional seed recorded with these inputs.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeBattleRope.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBattleRope.Affordance,
    AutoMovieArchetypeBattleRope.Dimension
  > {
    const { detail, ...rope } = params;
    return dressModel(
      createBattleRope(rope, seed),
      detail,
      STRENGTH_DRESSES.battleRope,
    );
  }

  /**
   * The affordance ids, the left ones at `+X`:
   *
   * - `anchor`: the bend of the rope, which goes round a post or a weight.
   * - `leftSwing`, `rightSwing`: the turn of each half about the vertical through
   *   its side of the anchor, degrees, positive counterclockwise from above.
   * - `leftAim`, `rightAim`: the lift of each half, degrees, positive upward.
   * - `leftTwist`, `rightTwist`: the turn of each half about its length, degrees.
   * - `leftDraw`, `rightDraw`: how far a handle has come toward the anchor, metres; a
   *   negative value takes up the slack until the half is taut.
   * - `leftGrip`, `rightGrip`: the handles.
   */
  export type Affordance =
    | "anchor"
    | "leftSwing" | "leftAim" | "leftTwist" | "leftDraw" | "leftGrip"
    | "rightSwing" | "rightAim" | "rightTwist" | "rightDraw" | "rightGrip";

  /**
   * The authored dimensions and the runs to the handles. The cord in each half
   * has to span the transverse offset to its handle even at full extension.
   * `pay` and `gather` are travel along the slide in metres.
   */
  export type Dimension =
    | "length" | "diameter" | "mass" | "height" | "post" | "spread" | "slack"
    | "hand" | "handleDiameter"
    | "half" | "reach" | "aside" | "fall" | "taut" | "cord" | "transverse" | "extended" | "pay" | "gather";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = BATTLE_ROPE_UNITS;

  /** Every size is the author's, so no dimension has a band. */
  export const BANDS = {} as const;

  /**
   * The parts that have a color of their own:
   *
   * - `rope`, `handles`: each its own.
   */
  export type Colored = "handles" | "rope";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = STRENGTH_COLORS.battleRope;

  /** One rope. Lengths are in metres. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    readonly location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `battleRope` when absent. */
    id?: string;

    /** The whole rope from end to end, its handles included. */
    length: number;

    /** Diameter of the rope. */
    diameter: number;

    /** The whole rope, kilograms. */
    mass: number;

    /** From the floor to the rope's axis at the anchor. */
    height: number;

    /** Between the two halves where they leave the anchor. */
    post: number;

    /** Between the two handles as they lie. */
    spread: number;

    /** How much nearer than stretched out the handles lie. */
    slack: number;

    /** Length of a handle. */
    hand: number;

    /** Diameter of a handle. */
    handleDiameter: number;

    /**
     * What was measured of the rope. With it each half is a limp cord that lies on
     * the floor and carries the waves of its handle; without it, a straight one.
     */
    matter?: IAutoMovieModelLine.IMatter;
  }

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    length: 15.24,
    diameter: 0.0381,
    mass: 11.34,
    height: 0.1,
    post: 0.12,
    spread: 0.5,
    slack: 0.8,
    hand: 0.19,
    handleDiameter: 0.042,
  } as const;

  /** A battle rope as one part, metres and kilograms. */
  export interface IPartParams {
    readonly length?: PartMeasure;
    readonly diameter?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly height?: PartMeasure;
    readonly post?: PartMeasure;
    readonly spread?: PartMeasure;
    readonly slack?: PartMeasure;
    readonly hand?: PartMeasure;
    readonly handleDiameter?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a battle rope as one part with its anchor at the origin and two handles toward `-Z`.
   *
   * Exposes `anchor`, `leftGrip`, `rightGrip`, and swivel/draw joints for each half.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareBattleRopePart(params);
  }
}
