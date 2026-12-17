import type { PlaceMotion } from "../../../motion-compiler/composition/PlaceMotion";
import { compilePlacedMotion } from "../../../motion-compiler/composition/compilePlacedMotion";
import { prepareHumanBaseSummary } from "../../../part-composition/prepareHumanBaseSummary";

/** Publish a planned rise on its placed clock; only a complete rise keeps its seat-off contact instant. */
export const compileRise: PlaceMotion<"yields"> = compilePlacedMotion(
  {
    type: "fixed",
    phase: "rise",
    merge: "part",
    decisive: "contact",
    yields: "source",
  },
  prepareHumanBaseSummary,
);
