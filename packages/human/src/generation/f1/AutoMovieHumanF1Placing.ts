import type {
  IAutoMovieHumanF1Placing,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { HUMAN_F1_PLACING_CHAIN } from "../../internal/native-body/f1-placing/HUMAN_F1_PLACING_CHAIN";
import { HUMAN_F1_PLACING_DIRECTIONS } from "../../internal/native-body/f1-placing/HUMAN_F1_PLACING_DIRECTIONS";
import { HUMAN_F1_PLACING_PATHS } from "../../internal/native-body/f1-placing/HUMAN_F1_PLACING_PATHS";
import { HUMAN_F1_PLACING_POINTS } from "../../internal/native-body/f1-placing/HUMAN_F1_PLACING_POINTS";

/**
 * F1's specimen placing preset, re-based into segment-local coordinates:
 * exposes the single shared `HUMAN_F1_PLACING_*` tables so every public and
 * internal consumer shares the same reference identities without duplication.
 *
 * Provisional maturity: every coordinate in `CHAIN`, `POINTS`, and `DIRECTIONS`
 * is an `Own` single-specimen reading of F1 in her reference pose.
 */
export namespace AutoMovieHumanF1Placing {
  /** The chain, parent first: each segment's origin in its parent's frame, mm, and its reference rotation `A_parent^T A_child` by rows. */
  export const CHAIN: IAutoMovieHumanSegmentJoint[] = HUMAN_F1_PLACING_CHAIN;

  /** Every datum and path centre: a joint centre reads `[0, 0, 0]` in the segment whose origin it is; a polyline's centres are `<name>.<index>`. */
  export const POINTS: Record<string, IAutoMovieHumanF1Placing.IPlaced> =
    HUMAN_F1_PLACING_POINTS;

  /** Every placing direction, shared with internal placing consumers (`HUMAN_F1_PLACING_DIRECTIONS`). */
  export const DIRECTIONS: Record<string, IAutoMovieHumanF1Placing.IPlaced> =
    HUMAN_F1_PLACING_DIRECTIONS;

  /** Every family's path as the names of its centres in `POINTS`. */
  export const PATHS: Record<string, string[]> = HUMAN_F1_PLACING_PATHS;
}
