import type { IAutoMovieHumanF1NativeLaw } from "@automovie/interface";

import type { IHumanTrunkLengthParams } from "../../trunk-connections/trunk-length/IHumanTrunkLengthParams";
import type { IHumanPlacingTable } from "../placement/IHumanPlacingTable";

/**
 * One reference's material stations and skeletal datums. Calibration, tape
 * candidates and full builds borrow this same table for the source lifetime.
 * All distances are millimetres along the corresponding original path.
 */
export interface IHumanNativeBuildParams {
  /** Ordered caliper stations on the trunk. */
  readonly wall: readonly (readonly [
    keyof IAutoMovieHumanF1NativeLaw.IFields["wall"],
    number,
  ])[];
  /** Arm calipers, with the wrist station on the hand path. */
  readonly arm: readonly (readonly [
    keyof IAutoMovieHumanF1NativeLaw.IFields["arm"],
    number,
  ])[];
  /** Leg calipers in increasing material order. */
  readonly leg: readonly (readonly [
    keyof IAutoMovieHumanF1NativeLaw.IFields["leg"],
    number,
  ])[];
  /** End of the arm path at its handoff to the wrist. */
  readonly armEndMm: number;
  /** Hand and foot calipers on the hand and leg paths respectively. */
  readonly extremities: Readonly<Record<"hand" | "foot", number>>;
  /** Named family and station of each representative digit. */
  readonly digits: Readonly<Record<"finger" | "toe", {
    readonly family: string;
    readonly station: number;
  }>>;
  /** Nominal caliper offsets from each root's first own section. */
  readonly rail: Readonly<Record<
    keyof IAutoMovieHumanF1NativeLaw.IFields["roots"],
    number
  >>;
  /** Periodic rail offsets used in addition to the nominal landings. */
  readonly armRails: readonly number[];
  readonly noseRails: readonly number[];
  /** Original skeleton, segment lengths and axial map controls. */
  readonly placing: IHumanPlacingTable;
  readonly lengths: IAutoMovieHumanF1NativeLaw.IFields["lengths"];
  readonly trunk: IHumanTrunkLengthParams;
}
