import type { PlaceMotion } from "../motion-compiler/composition/PlaceMotion";
import { compilePlacedMotion } from "../motion-compiler/composition/compilePlacedMotion";
import { prepareHumanBaseSummary } from "../part-composition/prepareHumanBaseSummary";

/** Publish a planned jump on its placed flight clock; only a complete jump keeps its decisive instant. */
export const compileJump: PlaceMotion = compilePlacedMotion(
  {
    type: "fixed",
    phase: "jump",
    merge: "part",
    decisive: "motion",
  },
  prepareHumanBaseSummary,
);
