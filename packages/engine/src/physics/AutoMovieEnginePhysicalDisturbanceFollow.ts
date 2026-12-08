import type { IPhysicalDisturbanceFollowState } from "../internal/physical-disturbance/IPhysicalDisturbanceFollowState";
import { followPhysicalDisturbanceFollow } from "../internal/physical-disturbance/followPhysicalDisturbanceFollow";
import { preparePhysicalDisturbanceFollow } from "../internal/physical-disturbance/preparePhysicalDisturbanceFollow";
import { preparePhysicalDisturbanceFollowCrossing } from "../internal/physical-disturbance/preparePhysicalDisturbanceFollowCrossing";
import { preparePhysicalDisturbanceFollowPiece } from "../internal/physical-disturbance/preparePhysicalDisturbanceFollowPiece";
import { preparePhysicalDisturbanceFollowReentry } from "../internal/physical-disturbance/preparePhysicalDisturbanceFollowReentry";
import { preparePhysicalDisturbanceFollowSpan } from "../internal/physical-disturbance/preparePhysicalDisturbanceFollowSpan";
import { preparePhysicalDisturbanceFollowSupportFollow } from "../internal/physical-disturbance/preparePhysicalDisturbanceFollowSupportFollow";
import { preparePhysicalDisturbanceFollowSwing } from "../internal/physical-disturbance/preparePhysicalDisturbanceFollowSwing";
import { preparePhysicalDisturbanceFollowSwingAt } from "../internal/physical-disturbance/preparePhysicalDisturbanceFollowSwingAt";
import { preparePlanarPolygonInside } from "../internal/planar-polygon/preparePlanarPolygonInside";
import type { AutoMovieEnginePhysicalBalanceTypes } from "./AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalDisturbanceForm } from "./AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "./AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "./AutoMovieEnginePhysicalPlanarPolygon";
import type { AutoMovieEnginePhysicalSupportSpanContacts } from "./AutoMovieEnginePhysicalSupportSpanContacts";

/**
 * A disturbance response followed piece by piece.
 *
 * The ICP controller's error and pivot constraint over a plan, the swing
 * feet's cubics and the prepared span's sampling.
 */
export namespace AutoMovieEnginePhysicalDisturbanceFollow {
  /**
   * Follow a reference on a support over an interval, piece by piece.
   *
   * Each form's start splits the error again; an unconstrained pivot outside
   * the support is held there. Returns the pieces and the end state.
   */
  export function follow(input: IFollowInput): IFollowResult {
    return followPhysicalDisturbanceFollow(input);
  }

  /** Prepare the reference and the support for every interval that shares them. */
  export function prepareFollow(
    prepared: Pick<IFollowInput, "reference" | "support" | "omega">,
  ): IPreparedFollow {
    return preparePhysicalDisturbanceFollow(prepared);
  }

  /** Bind support geometry before a reference is chosen or replanned. */
  export function prepareSupportFollow(
    support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
    omega: number,
    inside = preparePlanarPolygonInside(support),
  ): (reference: AutoMovieEnginePhysicalDisturbanceForm.IReference) => IPreparedFollow {
    return preparePhysicalDisturbanceFollowSupportFollow(
      support,
      omega,
      inside,
    );
  }

  /** The fixed-reference evaluator and its interval solver. */
  export interface IPreparedFollow {
    /** The reference's capture point and rate at second `t`. */
    at(t: number): AutoMovieEnginePhysicalIcpPlannerTools.IState;

    /** Follow the reference from a state over an interval, as `follow`. */
    follow(input: IPhysicalDisturbanceFollowState): IFollowResult;
  }

  /**
   * Find when a held pivot re-enters the support over a cubic reference.
   *
   * The path `ξ_d - ξ_d' / ω + K (ξ - ξ_d)`, `ξ = cmp + d e^(ω u)`, mixes a
   * polynomial and an exponential, so its first entry is bracketed on a grid
   * and bisected once at preparation; the interval's end if it stays out.
   *
   * @param support The support polygon in the world-aligned frame.
   * @param omega The pendulum's rate, per second.
   * @param within Prepared containment test for `support`.
   * @returns The stage of the cubic reference's value, which returns the reader
   *   from the held pivot, the capture point's offset from it, the error's
   *   split and the interval.
   */
  export function prepareCrossing(
    support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
    omega: number,
    within = preparePlanarPolygonInside(support),
  ): (
    value: (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IState,
  ) => (
    held: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    d: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    split: readonly ICrossingSplitItem[],
    start: number,
    end: number,
  ) => number {
    return preparePhysicalDisturbanceFollowCrossing(support, omega, within);
  }

  /**
   * Find when a held pivot re-enters the support over a constant-pivot form.
   *
   * With `s = e^(ω u)`, `ξ = cmp + d s` and `ξ_d = q + r s`, the pivot
   * `q + K (cmp - q + (d - r) s)` moves along a line in `s`, so the polygon
   * holds it over an interval found edge by edge; never if it stays out.
   *
   * @param support The support polygon in the world-aligned frame.
   * @param omega The pendulum's rate, per second.
   * @returns The reader from the form, the held pivot, the capture point's
   *   offset from it and the error's split.
   */
  export function prepareReentry(
    support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
    omega: number,
  ): (
    form: AutoMovieEnginePhysicalDisturbanceForm.IFormExp,
    held: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    d: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    split: readonly IReentrySplitItem[],
  ) => number {
    return preparePhysicalDisturbanceFollowReentry(support, omega);
  }

  /** A swing foot's cubic to its footstep. */
  export interface ISwing {
    /** The swinging foot's place in the response's feet. */
    limb: number;

    /** When the cubic starts and lands, local seconds. */
    start: number;

    /** When it lands. */
    end: number;

    /** Where and how fast the foot is as the cubic starts. */
    from: AutoMovieEnginePhysicalIcpPlannerTools.IState;

    /** The footstep. */
    to: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** The foot's world position and velocity in the action clock. */
    at(t: number): AutoMovieEnginePhysicalIcpPlannerTools.IState;
  }

  /** Bind a swing cubic when its endpoints and duration become known. */
  export function prepareSwing(swing: Omit<ISwing, "at">): ISwing {
    return preparePhysicalDisturbanceFollowSwing(swing);
  }

  /**
   * The reader of a swing foot's place and rate at a time on its latest cubic.
   *
   * @param swings Every foot's cubics in the order they were laid.
   * @param limb The foot's place in the response's feet.
   * @param bone The foot's endpoint bone.
   */
  export function prepareSwingAt(
    swings: readonly ISwing[],
    limb: number,
    bone: string,
  ): (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IState {
    return preparePhysicalDisturbanceFollowSwingAt(swings, limb, bone);
  }

  /** Prepare the span from its pieces. */
  export function prepareSpan(
    input: ISpanInput,
  ): AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanResult {
    return preparePhysicalDisturbanceFollowSpan(input);
  }

  /** Bind a piece once for both preparation and display. */
  export function preparePiece(
    piece: AutoMovieEnginePhysicalDisturbanceForm.IPiece,
    omega: number,
  ): IPreparedPiece {
    return preparePhysicalDisturbanceFollowPiece(piece, omega);
  }

  /** An authored piece and its two prepared readers. */
  export interface IPreparedPiece extends AutoMovieEnginePhysicalDisturbanceForm.IPiece {
    /** The piece's capture point and rate at second `t`. */
    capture(t: number): AutoMovieEnginePhysicalIcpPlannerTools.IState;

    /** The piece's centre of mass on the floor at second `t`. */
    center(t: number): AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
  }

  /** The result of `follow`. */
  export interface IFollowResult {
    /** The interval's pieces in time order. */
    pieces: IPreparedPiece[];

    /** The state at the interval's end. */
    state: AutoMovieEnginePhysicalDisturbanceForm.IState;
  }

  /** The `input` argument of `follow`. */
  export interface IFollowInput {
    /** The walking state every piece carries. */
    phase: AutoMovieEnginePhysicalDisturbanceForm.IPiece["phase"];

    /** The plan's capture point the controller tracks. */
    reference: AutoMovieEnginePhysicalDisturbanceForm.IReference;

    /**
     * The support polygon in `WORLD`'s frame.
     *
     * Fewer than three points never hold the pivot.
     */
    support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[];

    /** When the interval starts, local seconds. */
    start: number;

    /** When the interval ends, local seconds. */
    end: number;

    /** The capture point at the start. */
    xi: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** The centre of mass at the start. */
    c: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** The pendulum's natural frequency, per second. */
    omega: number;
  }

  /** One element of the `split` argument of `prepareCrossing`'s reader. */
  export interface ICrossingSplitItem {
    /** The error term's direction and size (`decompose`). */
    b: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** The controller gain on this term; the pivot gains `1 + gain`. */
    gain: number;
  }

  /** One element of the `split` argument of `prepareReentry`'s reader. */
  export interface IReentrySplitItem {
    /** The error term's direction and size (`decompose`). */
    b: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** The controller gain on this term; the pivot gains `1 + gain`. */
    gain: number;
  }

  /** The `input` argument of `prepareSpan`. */
  export interface ISpanInput {
    /** The response's closed-form pieces in time order. */
    pieces: readonly IPreparedPiece[];

    /** The span's branch points in time order, returned as given. */
    branches: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanBranch[];

    /** The last recovery step, if the response steps. */
    footstep: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanResult["footstep"];

    /** The stated disturbance: its omega, mass, gravity, floor and centre. */
    input: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanInput;

    /** When the body is handed back to the physics, local seconds. */
    end: number;

    /** Each foot's endpoint on the floor at a time, in the feet's order. */
    feet: readonly ((t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor)[];

    /** Each contact change, with the outlines of the feet it keeps planted. */
    contacts: readonly ISpanContact[];
  }

  /** A contact key and the outlines holding until the next key. */
  export interface ISpanContact {
    /** The second the contact change takes effect. */
    start: number;

    /** The outlines of the planted feet until the next key. */
    outlines: readonly AutoMovieEnginePhysicalSupportSpanContacts.IContact[];

  }
}
