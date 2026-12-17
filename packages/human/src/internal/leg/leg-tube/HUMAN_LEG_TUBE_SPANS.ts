import { HUMAN_LEG_GUIDES_ANGLES } from "../leg-guides/HUMAN_LEG_GUIDES_ANGLES";
import { HUMAN_LEG_TUBE_COUNT } from "./HUMAN_LEG_TUBE_COUNT";

/** Knot spans of one sector. */
export const HUMAN_LEG_TUBE_SPANS: number = HUMAN_LEG_TUBE_COUNT /
  HUMAN_LEG_GUIDES_ANGLES.length;
