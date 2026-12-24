import { handSite } from "../human-goals/handSite";
import type { IHumanAction } from "./IHumanAction";

/**
 * Both arms share a phase clock. When one hand names the other hand's
 * coincident material goal, use the same external frame for both chains.
 * This avoids reading either hand's unsettled pose during a simultaneous fit.
 */
export function pairedArms(
  left: Arm["props"],
  right: Arm["props"],
): readonly [Arm, Arm] {
  function bind(arm: Arm["props"], other: Arm["props"]): Arm {
    const stages = arm.stages.map((stage) => {
      if (stage.type !== "goal") return stage;
      const { target, offset, track, align } = stage.goal;
      if (
        target.type !== "site" || target.entity || target.along || offset || track === "frozen"
      )
        return stage;
      const peer = other.stages.find((candidate) => candidate.start === stage.start);
      if (peer?.type !== "goal" || peer.end !== stage.end || peer.goal.offset)
        return stage;
      const { effector } = peer.goal;
      if (effector.type !== "hand" || effector.side !== other.side ||
          target.site !== handSite(other.side, effector.surface)) return stage;
      const source = peer.goal.target;
      if (source.type === "site" && !source.entity) return stage;
      // Two opposed surface registrations cancel the half turn about Z.
      const reversed = peer.goal.align === "contact" || (!peer.goal.align && source.type === "site");
      const alignment: "contact" | "frame" = (align !== "frame") === reversed ? "frame" : "contact";
      return { ...stage, goal: { ...stage.goal, target: source, track: peer.goal.track, align: alignment } };
    });
    return { type: "reachArm", props: { ...arm, stages } };
  }
  return [bind(left, right), bind(right, left)];
}

type Arm = Extract<IHumanAction.Part, { type: "reachArm" }>;
