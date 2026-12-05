import { prepareHumanRangeDegrees } from "../../../reach-range/prepareHumanRangeDegrees";
import { prepareHumanRangeLean } from "../../../reach-range/prepareHumanRangeLean";

/**
 * The law's unchanged provisional clinical angle levels, degrees.
 */
export const ANGLES: Record<ANGLESEntry, number> = {
  recline: prepareHumanRangeLean()("half"),
  hip: prepareHumanRangeDegrees("leftUpperLeg", "flexion")({
    level: "deep",
    scale: 1.1,
  }),
  lying: prepareHumanRangeDegrees("leftLowerLeg", "flexion")("slight"),
  neck: prepareHumanRangeDegrees("neck", "flexion")("half"),
  lift: prepareHumanRangeDegrees("leftUpperArm", "flexion")({
    level: "slight",
    scale: 0.5,
  }),
  open: prepareHumanRangeDegrees("leftUpperArm", "abduction")("slight"),
  elbow: prepareHumanRangeDegrees("leftLowerArm", "flexion")({
    level: "light",
    scale: 0.8,
  }),
};

/**
 * The alternatives of `ANGLESEntry`'s site.
 */
type ANGLESEntry =
  | "recline"
  | "hip"
  | "lying"
  | "neck"
  | "lift"
  | "open"
  | "elbow";
