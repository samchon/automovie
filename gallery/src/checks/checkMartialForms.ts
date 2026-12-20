import assert from "node:assert/strict";

import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";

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
        bow?.program === "gesture" && authored?.name === "gesture" && authored.params?.kind === "bow",
        `${subject} does not finish with its bow`,
      );
      assert.ok(bow.interval.end > bow.entry, `${subject} has no time to show its bow`);
      return bow.entry;
    });
    assert.deepEqual(bows, [reset.interval.end, reset.interval.end, reset.interval.end]);
  },
};
