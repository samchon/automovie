import type { IAutoMoviePose } from "@automovie/interface";
import assert from "node:assert/strict";

import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";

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
        bow?.program === "bow" && authored?.name === "bow",
        `${subject} does not finish with its bow`,
      );
      assert.ok(bow.interval.end > bow.entry, `${subject} has no time to show its bow`);
      const strokeStart = readPerformance.eventTime(bow, "stroke");
      const strokeEnd = readPerformance.eventTime(bow, "strokeLeave");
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
