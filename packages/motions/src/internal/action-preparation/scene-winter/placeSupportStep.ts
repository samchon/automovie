import type { PlaceMotion } from "../../motion-compiler/composition/PlaceMotion";
import { compilePlacedMotion } from "../../motion-compiler/composition/compilePlacedMotion";
import { prepareHumanBaseSummary } from "../../part-composition/prepareHumanBaseSummary";

/** Place a support step, keeping the placed prefix's contact after a refused transfer. */
export const placeSupportStep: PlaceMotion<"yields"> = compilePlacedMotion(
  {
    type: "fixed",
    phase: "travel",
    merge: "part",
    decisive: "contact",
    yields: "source",
    prefix: "placed",
  },
  prepareHumanBaseSummary,
);
