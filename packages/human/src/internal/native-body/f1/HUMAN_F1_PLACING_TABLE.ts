import { HUMAN_F1_PLACING_CHAIN } from "../f1-placing/HUMAN_F1_PLACING_CHAIN";
import { HUMAN_F1_PLACING_DIRECTIONS } from "../f1-placing/HUMAN_F1_PLACING_DIRECTIONS";
import { HUMAN_F1_PLACING_PATHS } from "../f1-placing/HUMAN_F1_PLACING_PATHS";
import { HUMAN_F1_PLACING_POINTS } from "../f1-placing/HUMAN_F1_PLACING_POINTS";
import type { IHumanPlacingTable } from "../placement/IHumanPlacingTable";

/**
 * Pure F1 specimen placement table aggregating the re-based reference chain,
 * segment-local landmarks/datums, orientation directions, and family centre
 * sequences (`Own` single-specimen preset).
 */
export const HUMAN_F1_PLACING_TABLE: IHumanPlacingTable = {
  chain: HUMAN_F1_PLACING_CHAIN,
  points: HUMAN_F1_PLACING_POINTS,
  directions: HUMAN_F1_PLACING_DIRECTIONS,
  paths: HUMAN_F1_PLACING_PATHS,
};
