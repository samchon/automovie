import type { IAutoMovieHumanLegStations } from "@automovie/interface";

import { HUMAN_LEG_STATIONS_BEND } from "../../internal/leg/leg-stations/HUMAN_LEG_STATIONS_BEND";
import { HUMAN_LEG_STATIONS_COARSEST } from "../../internal/leg/leg-stations/HUMAN_LEG_STATIONS_COARSEST";
import { HUMAN_LEG_STATIONS_DENSITY_STEP } from "../../internal/leg/leg-stations/HUMAN_LEG_STATIONS_DENSITY_STEP";
import { HUMAN_LEG_STATIONS_RANGES } from "../../internal/leg/leg-stations/HUMAN_LEG_STATIONS_RANGES";
import { HUMAN_LEG_STATIONS_ROW_TURN } from "../../internal/leg/leg-stations/HUMAN_LEG_STATIONS_ROW_TURN";
import { humanLegStationsHeightAt } from "../../internal/leg/leg-stations/humanLegStationsHeightAt";
import { humanLegStationsLayers } from "../../internal/leg/leg-stations/humanLegStationsLayers";
import { humanLegStationsRange } from "../../internal/leg/leg-stations/humanLegStationsRange";

/**
 * The leg's stations: where landmarks stand on the bones and where the chain's
 * layers stand between the two rings.
 *
 * A station is the height of a section's origin on the leg's axis (the chain's
 * own parameter). Every landmark is a share of a bone from its joint (the thigh
 * from the hip centre to the knee centre, the shank from the knee centre to the
 * ankle centre), never a fraction of the distance between the rings, so the
 * foot's ring height and the crotch height move no landmark.
 *
 * Layers are spaced by one density, equidistributed between the rings: no
 * spacing coarser than the rows' finest pitch; within a joint's bend, close
 * enough that a row turns by no more than {@link ROW_TURN} under the joint's
 * whole range of motion; and under the crotch ring, doubling from the trunk's
 * first row so the rows either side of the ring match.
 */
export namespace AutoMovieHumanLegStations {
  /**
   * Skin depths either side of a joint over which its bend spreads, as the
   * rig's cut does: the frames turn over it and its rows are spaced in it.
   */
  export const BEND = HUMAN_LEG_STATIONS_BEND;

  /**
   * Largest turn of a row under a joint's whole range of motion, radians (12
   * degrees).
   */
  export const ROW_TURN = HUMAN_LEG_STATIONS_ROW_TURN;

  /**
   * The leg joints' flexion ranges in degrees, the pose channels'
   * `legs.<side>.*` rows (sourced in `docs/anatomy/joint-range.md`), which
   * generation may not import.
   */
  export const RANGES = HUMAN_LEG_STATIONS_RANGES;

  /**
   * The coarsest layer spacing, world mm: below the 10 mm step of the reference
   * pack's leg curves, so a leg holds at least as many layers as the references
   * (72 on f1).
   */
  export const COARSEST = HUMAN_LEG_STATIONS_COARSEST;

  /** Integration step of the layer density, mm. */
  export const DENSITY_STEP = HUMAN_LEG_STATIONS_DENSITY_STEP;

  /** A joint's whole range of motion along its flexion channel, radians. */
  export function range(
    channel: IAutoMovieHumanLegStations.RangeChannel,
  ): number {
    return humanLegStationsRange(channel);
  }

  /**
   * The height of a landmark on a bone.
   *
   * @param bones The joints' heights.
   * @param segment The thigh runs from the hip centre (share 0) to the knee
   *   centre (1), the shank from the knee centre (0) to the ankle centre (1).
   * @param share Share of the bone's length; a share outside 0 to 1 extends it.
   * @returns Height of the point on the bone line, mm.
   */
  export function heightAt(
    bones: IAutoMovieHumanLegStations.IBones,
    segment: IAutoMovieHumanLegStations.Segment,
    share: number,
  ): number {
    return humanLegStationsHeightAt(bones, segment, share);
  }

  /**
   * Stations of the layers, by equidistribution of one density.
   *
   * @param input The rings, the bends and the spacing limits.
   * @returns Strictly increasing stations from the ankle ring to the crotch
   *   ring, both included.
   */
  export function layers(input: IAutoMovieHumanLegStations.IInput): number[] {
    return humanLegStationsLayers(input);
  }
}
