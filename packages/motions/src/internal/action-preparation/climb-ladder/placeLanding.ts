import type { PlaceMotion } from "../../motion-compiler/composition/PlaceMotion";
import { compilePlacedMotion } from "../../motion-compiler/composition/compilePlacedMotion";
import { prepareHumanBaseSummary } from "../../part-composition/prepareHumanBaseSummary";

/** Place a floor-to-landing ladder route as one fixed `climb` phase. */
export const placeLanding: PlaceMotion = compilePlacedMotion(
  {
    type: "fixed",
    phase: "climb",
    family: "climbLadder",
    merge: "part",
    decisive: "none",
  },
  prepareHumanBaseSummary,
);
