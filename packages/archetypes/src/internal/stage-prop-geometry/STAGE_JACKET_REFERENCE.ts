import type { AutoMovieArchetypeStageJacket } from "../../models/props/equipment/AutoMovieArchetypeStageJacket";
import { STAGE_JACKET_WALL } from "./STAGE_JACKET_WALL";

/** What a stage jacket measures where its author says nothing, metres; all authored. */
export const STAGE_JACKET_REFERENCE = {
  wall: STAGE_JACKET_WALL,
  backRoom: 0.11,
  collarHeight: 0.036,
  collarDiameter: 0.036,
  collarLength: 0.07,
  zipStop: 0.01,
  pullWidth: 0.027,
  pullHeight: 0.021,
  pocketMouth: 0.04,
  pocketRoom: 0.03,
  lining: 0.002,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeStageJacket.Dimension, number>>
>;
