import { hullPhysicalSupportSpanContacts } from "../internal/physical-support/hullPhysicalSupportSpanContacts";
import { PHYSICAL_SUPPORT_SPAN_CONTACTS_WORLD } from "../internal/physical-support/PHYSICAL_SUPPORT_SPAN_CONTACTS_WORLD";
import { preparePhysicalSupportSpanContactsCaptureRegion } from "../internal/physical-support/preparePhysicalSupportSpanContactsCaptureRegion";
import { preparePhysicalSupportSpanContactsCaptureRegionAt } from "../internal/physical-support/preparePhysicalSupportSpanContactsCaptureRegionAt";
import { preparePhysicalSupportSpanContactsLoads } from "../internal/physical-support/preparePhysicalSupportSpanContactsLoads";
import { remainingPhysicalSupportSpanContacts } from "../internal/physical-support/remainingPhysicalSupportSpanContacts";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "./AutoMovieEnginePhysicalPlanarPolygon";

/**
 * A push response's support pieces for any number of planted limbs.
 *
 * The support polygon, the support left while a limb swings, the capture
 * region and the weight's split, with no branch on limb count or anatomy;
 * the footfall pattern decides the steps. Points are world floor `(x, z)`,
 * metres; polygons are in the frame of {@link WORLD}.
 */
export namespace AutoMovieEnginePhysicalSupportSpanContacts {
  /** The world-aligned frame every polygon here is in. */
  export const WORLD: AutoMovieEnginePhysicalPlanarPolygon.IFrame = PHYSICAL_SUPPORT_SPAN_CONTACTS_WORLD;

  /** A planted limb's contact on the floor. */
  export interface IContact {
    /** The limb's support endpoint bone, a footfall-pattern limb. */
    bone: string;

    /** Its floor witnesses, world x and z; one point for a point contact. */
    points: readonly IContactPoint[];
  }

  /** A planted contact's share of the weight. */
  export interface ILoad {
    /** The contact's bone. */
    bone: string;

    /** Its share of m g at the pivot, the shares summing to one. */
    share: number;
  }

  /**
   * The support polygon: the convex hull of the planted contacts' witnesses.
   *
   * @param contacts The planted contacts, any number.
   * @returns The hull, in the frame of {@link WORLD}.
   */
  export function hull(contacts: readonly IContact[]): AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
    return hullPhysicalSupportSpanContacts(contacts);
  }

  /**
   * The support left while a limb swings: the hull of the other contacts.
   *
   * @param contacts The planted contacts.
   * @param swing The swinging limb's bone.
   * @returns The hull without it.
   */
  export function remaining(
    contacts: readonly IContact[],
    swing: string,
  ): AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
    return remainingPhysicalSupportSpanContacts(contacts, swing);
  }

  /** A disc the swinging limb can reach, in the frame of {@link WORLD}. */
  export interface IReach {
    /** Its centre. */
    center: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** Its radius, metres. */
    radius: number;
  }

  /**
   * IHMC's one-step capture region on the support left while a limb swings.
   *
   * The raw region of the remaining polygon (l.165-218) cut by every reach
   * disc instead of the biped's fan, as the quadruped's step adjustment
   * bounds a step (IHMC 201903, l.143-150). Each disc samples
   * `MAX_CAPTURE_REGION_POLYGON_POINTS - 1` points; a capture point inside
   * the support leaves the discs' intersection alone.
   *
   * @param input The remaining polygon and capture point in {@link WORLD},
   *   the pendulum's rate, per second, and the reachable discs.
   * @param input The remaining support polygon and the capture point, in the
   *   frame of {@link WORLD}, the pendulum's rate, per second, and the discs
   *   the swinging limb can reach.
   * @returns The reader of the region by swing time left, seconds; empty
   *   when there is none.
   * @returns The reader of the region, in the frame of {@link WORLD}, with a
   *   swing time left, seconds; empty when there is none.
   */
  export function prepareCaptureRegion(
    input: ICaptureRegionInput,
  ): (remaining: number) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
    return preparePhysicalSupportSpanContactsCaptureRegion(input);
  }

  /** Bind a stance and its reach before reading its capture point. */
  export function prepareCaptureRegionAt<State>(
    polygon: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
    omega: number,
    reach: readonly IReachAt<State>[],
  ): (
    capture: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    state: State,
  ) => (remaining: number) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
    return preparePhysicalSupportSpanContactsCaptureRegionAt<State>(polygon, omega, reach);
  }

  /**
   * Split the weight at the pivot over the planted contacts.
   *
   * The least-norm shares, `Σ w_i = 1`, `Σ w_i p_i = pivot`, `w_i >= 0`, as
   * IHMC's `WrenchMatrixCalculator` weighs `ρ`. An outside pivot is first
   * projected onto the hull; collinear contacts keep the line's coordinate,
   * and one contact takes everything.
   *
   * @param contacts The planted contacts.
   * @returns The reader of each contact's share, in input order, from the
   *   pivot, world X and Z; it throws with the inputs if the solver fails.
   */
  export function prepareLoads(
    contacts: readonly IContact[],
  ): (pivot: ILoadsPivot) => ILoad[] {
    return preparePhysicalSupportSpanContactsLoads(contacts);
  }

  /** One element of `points` of `IContact`. */
  export interface IContactPoint {
    /** The world x coordinate, metres. */
    x: number;

    /** The world z coordinate, metres. */
    z: number;
  }

  /** The `input` argument of `prepareCaptureRegion`. */
  export interface ICaptureRegionInput {
    /** The remaining support polygon, in the frame of {@link WORLD}. */
    polygon: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[];

    /** The capture point, in the frame of {@link WORLD}. */
    capture: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** The pendulum's rate, per second. */
    omega: number;

    /** The discs the swinging limb can reach. */
    reach: readonly IReach[];
  }

  /** A reach limit whose radius is fixed and centre may move with the body. */
  export interface IReachAt<State> extends Omit<IReach, "center"> {
    /** The fixed centre, or the reader of the centre at a body state. */
    center:
      | AutoMovieEnginePhysicalPlanarPolygon.IPoint
      | ((state: State) => AutoMovieEnginePhysicalPlanarPolygon.IPoint);
  }

  /** The pivot of `prepareLoads`'s reader. */
  export interface ILoadsPivot {
    /** The world x coordinate, metres. */
    x: number;

    /** The world z coordinate, metres. */
    z: number;
  }
}
