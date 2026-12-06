import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { courtRimHand } from "./courtRimHand";

test("keeps one palm at the front and two palms on the mirrored rim arcs", () => {
  for (const [side, hands, share] of [
    ["left", 1, 0.25],
    ["right", 1, 0.25],
    ["left", 2, 0.375],
    ["right", 2, 0.125],
  ] as const)
    assert.deepEqual(courtRimHand("basket", 0.23, side, hands), {
      effector: { type: "hand", side },
      target: {
        type: "ring",
        of: { type: "site", entity: "basket", site: "rimOpening" },
        radius: 0.23,
        share,
      },
      track: "live",
    });
});
