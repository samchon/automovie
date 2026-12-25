import type { AutoMovieArchetypeStageWorm } from "../../models/props/equipment/AutoMovieArchetypeStageWorm";

/**
 * How a worm is made where its author states nothing: estimated.
 * One turn and a half round the exterior circle, with the run to the neck,
 * measures the 13 inches the manual gives a branch.
 */
export const STAGE_WORM_BUILD: Readonly<AutoMovieArchetypeStageWorm.IBuild> = {
  turns: 1.5,
  wound: 0.85,
  point: 2,
  tip: 0.05,
  taper: 0.25,
};
