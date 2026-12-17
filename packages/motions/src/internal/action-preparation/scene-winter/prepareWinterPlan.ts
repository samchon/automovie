import type { PlaceMotion } from "../../motion-compiler/composition/PlaceMotion";
import { compilePlacedMotion } from "../../motion-compiler/composition/compilePlacedMotion";
import { prepareHumanBaseSummary } from "../../part-composition/prepareHumanBaseSummary";

/** Prepare a winter travel plan as a one-phase action, with an optional event. */
export const prepareWinterPlan: PlaceMotion<"yields"> = compilePlacedMotion(
  {
    type: "fixed",
    phase: "travel",
    merge: "part",
    decisive: "contact",
    yields: "source",
  },
  prepareHumanBaseSummary,
);
