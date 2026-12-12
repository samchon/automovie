import type { AutoMovieHumanPreparedSkin } from "../skeleton/AutoMovieHumanPreparedSkin";

/**
 * Keep the Campaign 5 controls on their original rig. The corrective DQ
 * control is the common baseline for both linear and uncorrected views.
 * Every Campaign 6 matrix shares the same preparation except that the
 * pre-contact survey disables contact projection.
 */
export function humanCaptureSkinOptions(
  pose: string,
): Pick<AutoMovieHumanPreparedSkin.IPrepareOptions, "method" | "correctives" | "contact" | "bodyRig"> {
  const linear: boolean = pose === "pose-matrix-lbs";
  const uncorrected: boolean = pose === "pose-matrix-nocorrective";
  return {
    method: linear ? "linear" : "dual-quaternion",
    correctives: !uncorrected,
    contact: pose !== "contact-matrix-before",
    ...(!linear && !uncorrected && pose !== "pose-matrix-corrective"
      ? { bodyRig: true }
      : {}),
  };
}
