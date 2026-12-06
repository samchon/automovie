import type { StageShaftConstructionBuilder } from "./StageShaftConstructionBuilder";

/**
 * One form adds its visible top and optional contacts to the drawn shaft.
 */
export type StageShaftConstructionDecorate = (
  builder: StageShaftConstructionBuilder,
  height: number,
  shaftTop: number,
  shaftRadius: number,
) => void;
