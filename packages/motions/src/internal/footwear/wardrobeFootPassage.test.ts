import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { wardrobeFootPresentations } from "./wardrobeFootPresentations";

test("starting bend and placement favor the actual reaching side", (): void => {
  for (const [foot, hand, knees, abductions] of [
    ["left", "left", [78, 87, 69], [11, 2]],
    ["left", "right", [69, 78, 87], [11, 20]],
    ["right", "right", [77, 86, 68], [11, 2]],
    ["right", "left", [68, 77, 86], [11, 20]],
  ] as const) {
    const presentations = wardrobeFootPresentations(foot, hand);
    assert.deepEqual(presentations, knees.flatMap((knee) =>
      abductions.map((abduction) => ({ knee, abduction, lean: "auto" })),
    ));
  }
});
