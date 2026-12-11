import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/**
 * The refusal of a goal whose continued arm lost every swivel connected to its
 * seed that takes the hand's asked turn while another elbow path still takes
 * it (`IAutoMovieSwivelSeed.vanished`), told apart from every other refusal by
 * its class, so a plan-time query of the arc continuation
 * (`fitHumanLimb`) reads it as no fit and throws every other. A turn
 * no elbow path takes at all (`IAutoMovieSwivelSeed.unreached`) is not refused:
 * the fit refines its own seed and the rotation gives way (`fitHumanLimb`).
 */
export class HumanLimbVanishedRefusal {
  declare readonly kind: "reach";
  declare readonly axis: "rotation";
  declare readonly value: "leftArm" | "rightArm";
  declare readonly reason: string;

  public constructor(limb: "leftArm" | "rightArm") {
    Object.assign(this, createHumanMotionAbort({
      kind: "reach",
      axis: "rotation",
      value: limb,
      reason: `the ${limb}'s hand turn leaves every swivel its continued elbow can reach: the arc of swivels where the wrist's range and the forearm's twist admit the turn vanished, and the next lies on another elbow path`,
      fix: "ease the hand's asked turn or move its site so one elbow path keeps it, or plan the span so the elbow changes path between frames",
    }));
  }

  /**
   * Carry the reported arm through one mirror. Other errors pass unchanged.
   */
  public static reflected(error: unknown): unknown {
    return error instanceof HumanLimbVanishedRefusal
      ? new HumanLimbVanishedRefusal(
          error.value === "leftArm" ? "rightArm" : "leftArm",
        )
      : error;
  }
}
