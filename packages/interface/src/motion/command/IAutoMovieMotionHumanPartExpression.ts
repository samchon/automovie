import type { AutoMovieFacialRegion } from "../../expression/AutoMovieFacialRegion";
import type { IAutoMovieFacialAsymmetry } from "../../expression/IAutoMovieFacialAsymmetry";
import type { IAutoMovieMotionHumanExpressionEnvelope } from "../human/authoring/IAutoMovieMotionHumanExpressionEnvelope";
import type { IAutoMovieMotionHumanExpressionKeys } from "../human/authoring/IAutoMovieMotionHumanExpressionKeys";

/**
 * Show an expression on the face over the instants of an action.
 *
 * The compiled face is read on `IAutoMovieMotionSample.expression`. The part
 * moves no bone. An action cut before its expression has gone releases it over
 * the length of its own last ramp.
 *
 * The part writes the channels its expressions name and no other. Two parts
 * that write one channel over the same seconds at one priority are a finding,
 * never an average.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartExpression<
  Instant extends string = string,
> {
  /** Operation requested on the enclosing action clock. */
  readonly type: "expression";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: {
    /** What the face shows, and when. */
    readonly face:
      | IAutoMovieMotionHumanExpressionKeys<Instant>
      | IAutoMovieMotionHumanExpressionEnvelope<Instant>;

    /**
     * How the two sides depart from the expression, on top of the expression's
     * own asymmetry. Absent: they do not.
     */
    readonly asymmetry?: IAutoMovieFacialAsymmetry;

    /**
     * Which tier of the face it belongs to; `beat` when absent.
     *
     * - `base`: a resting mood that other expressions pass over.
     * - `beat`: an expression of the action, taking its channels from the base.
     * - `micro`: a brief trace added to what the face shows.
     * - `override`: an expression that takes its channels from every other tier.
     */
    readonly priority?: "base" | "beat" | "micro" | "override";

    /**
     * The regions it may write. Channels of other regions are left to other
     * parts. Absent: the whole face.
     *
     * @minItems 1
     */
    readonly mask?: readonly AutoMovieFacialRegion[];
  };
}
