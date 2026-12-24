import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "./IGoalContext";

/**
 * Intervals whose material frames depend on a later limb solve.
 *
 * @param rigs Tells which hand of a partner a touch takes to a declared place.
 */
export function drivenLimbs(
  actions: readonly IHumanAction[],
  rigs: IGoalContext["rigs"],
): IGoalContext["driven"] {
  const driven = new Map<string, Map<string, IAutoMovieMotionInterval[]>>();
  function mark(
    row: Reader.IAction,
    limb: AutoMovieHumanLimb,
    from?: string,
    to?: string,
    id: string = row.performer,
  ): void {
    const start = from === undefined
      ? row.entry
      : row.instants.find((item) => item.name === from)?.filmSecond;
    const end = to === undefined
      ? row.interval.end
      : row.instants.find((item) => item.name === to)?.filmSecond;
    if (start === undefined || end === undefined || start > row.interval.end)
      return;
    const window = { start, end: Math.min(row.interval.end, end) };
    const bones = driven.get(id) ??
      new Map<string, IAutoMovieMotionInterval[]>();
    const side = limb === "leftArm" || limb === "leftLeg" ? "left" : "right";
    const arm = limb.endsWith("Arm");
    for (
      const suffix of
      arm ? ["UpperArm", "LowerArm", "Hand"] : ["UpperLeg", "LowerLeg", "Foot"]
    ) {
      const bone = side + suffix;
      const windows = bones.get(bone) ?? [];
      windows.push(window);
      bones.set(bone, windows);
    }
    driven.set(id, bones);
  }
  for (const { row, parts, score } of actions) {
    if (score) {
      const from = row.entry + score.start;
      const to = Math.min(
        row.interval.end,
        score.returnEnd === undefined
          ? row.interval.end
          : row.entry + score.returnEnd,
      );
      if (from <= row.interval.end) for (
        const side of
        new Set(score.contacts.map((
        { side },
      ) => side))
      ) {
        const bones = driven.get(row.performer) ??
          new Map<string, IAutoMovieMotionInterval[]>();
        for (const suffix of ["UpperArm", "LowerArm", "Hand"]) {
          const bone = side + suffix;
          const windows = bones.get(bone) ?? [];
          windows.push({ start: from, end: to });
          bones.set(bone, windows);
        }
        driven.set(row.performer, bones);
      }
    }
    for (const part of parts) {
      if (part.type === "limb") {
        if (part.props.on || part.props.alternatives)
          mark(row, part.props.limb, part.props.start, part.props.end);
      }
      if (part.type === "reachArm")
        mark(row, `${part.props.side}Arm`, part.props.start, part.props.back);
      if (part.type === "bearingBear" && part.props.effector.type === "hand")
        mark(row, `${part.props.effector.side}Arm`);
      if (part.type === "meetingLink")
        for (
          const { effector, on, at, start = part.props.start, end = part.props.end } of
          part.props.holds
        ) {
          if (effector.type === "hand" || effector.type === "forearm")
            mark(row, `${effector.side}Arm`, start, end);
          const taken = at && effector.type === "hand"
            ? rigs.get(part.props.partner)?.sites.get(on.site)?.bone
            : undefined;
          if (taken === "leftHand" || taken === "rightHand")
            mark(row, taken === "leftHand" ? "leftArm" : "rightArm", start, end, part.props.partner);
        }
    }
  }
  return driven;
}
