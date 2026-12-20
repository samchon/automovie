import type { IAutoMoviePose } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function positiveFlexion(entry: unknown): boolean {
  if (!Array.isArray(entry) || entry.length === 0) return false;
  const sagittal: unknown = entry[0];
  if (typeof sagittal === "number") return sagittal > 0;
  if (isRecord(sagittal)) {
    return (
      (typeof sagittal.expert === "number" && sagittal.expert > 0) ||
      (typeof sagittal.novice === "number" && sagittal.novice > 0)
    );
  }
  return false;
}

function isBowDeclaration(action: IPlaygroundComposition.IAction | undefined): boolean {
  if (action === undefined) return false;
  if (action.name === "gestureBow") return true;
  if (action.name !== "gesture" || action.params === undefined) return false;
  if (action.params.kind === "bow") return true;
  const operations: unknown = action.params.operations;
  if (!Array.isArray(operations)) return false;
  return operations.some((op: unknown): boolean => {
    if (!isRecord(op)) return false;
    if (op.type === "trunkLean") return true;
    if (op.type !== "add" || !isRecord(op.props) || !isRecord(op.props.angles)) return false;
    return (
      positiveFlexion(op.props.angles.spine) ||
      positiveFlexion(op.props.angles.chest) ||
      positiveFlexion(op.props.angles.upperChest)
    );
  });
}

function trunkFlexion(pose: IAutoMoviePose): number {
  let total = 0;
  for (const joint of pose.joints) {
    if (joint.bone === "spine" || joint.bone === "chest" || joint.bone === "upperChest") {
      total += joint.flexion ?? 0;
    }
  }
  return total;
}

/** The students bow on one cue after completing their different forms. */
export const checkMartialForms: checkSceneTakes.IReader = {
  scene: "martial-forms",
  takes: [0, 1, 2, 3],
  read: ({ composition, performance }) => {
    const reset = readPerformance.actions(performance, "k2", false).at(-2);
    assert.ok(reset?.program === "stand", "k2 resets to stand before the bow");
    const bows = ["k1", "k2", "k3"].map((subject): number => {
      const bow = readPerformance.actions(performance, subject, false).at(-1);
      const authored = composition.performers.find((person) => person.subject === subject)?.actions.at(-1);
      assert.ok(
        bow?.program === "gesture" && isBowDeclaration(authored),
        `${subject} does not finish with its bow`,
      );
      assert.ok(bow.interval.end > bow.entry, `${subject} has no time to show its bow`);
      const strokeStart = readPerformance.eventTime(bow, "strokeStart");
      const strokeEnd = readPerformance.eventTime(bow, "strokeEnd");
      assert.ok(
        strokeStart > bow.entry && strokeEnd >= strokeStart && strokeEnd < bow.interval.end,
        `${subject} bow stroke window is out of order`,
      );
      const readPose = readPerformance.pose(performance, subject);
      const entryFlexion = trunkFlexion(readPose(bow.entry));
      const peakFlexion = trunkFlexion(readPose((strokeStart + strokeEnd) / 2));
      const endFlexion = trunkFlexion(readPose(bow.interval.end));
      assert.ok(
        peakFlexion - entryFlexion >= 15,
        `${subject} does not bow forward (trunk flexion delta ${(peakFlexion - entryFlexion).toFixed(1)} deg)`,
      );
      assert.ok(
        peakFlexion - endFlexion >= 10,
        `${subject} does not rise back up after bowing (return ${(peakFlexion - endFlexion).toFixed(1)} deg)`,
      );
      return bow.entry;
    });
    assert.deepEqual(bows, [reset.interval.end, reset.interval.end, reset.interval.end]);
  },
};
