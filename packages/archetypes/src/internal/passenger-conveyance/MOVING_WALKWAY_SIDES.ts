import type { AutoMovieArchetypeMovingWalkway } from "../../models/architecture/building/AutoMovieArchetypeMovingWalkway";
import { ESCALATOR_BUILD } from "./ESCALATOR_BUILD";

/** What stands beside a walkway's band where its author states nothing: as on an escalator. */
export const MOVING_WALKWAY_SIDES: AutoMovieArchetypeMovingWalkway.ISides = {
  skirt: ESCALATOR_BUILD.skirt,
  balustrade: ESCALATOR_BUILD.balustrade,
};
