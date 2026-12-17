import type { PlaceMotion } from "../../motion-compiler/composition/PlaceMotion";
import { compilePlacedMotion } from "../../motion-compiler/composition/compilePlacedMotion";
import { prepareHumanBaseSummary } from "../../part-composition/prepareHumanBaseSummary";

/** Publish a planned mobility action on its placed travel clock with the law's cuts and yields. */
export const compileMobilityPlan: PlaceMotion<"yields"> = compilePlacedMotion(
  {
    type: "fixed",
    phase: "travel",
    merge: "part",
    decisive: "contact",
    yields: "source",
  },
  prepareHumanBaseSummary,
);
