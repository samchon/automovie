import { preparedLimbTrack } from "../../../../../../tooling/test-runner/src/support/motions/preparedLimbTrack";
import { preparedPostureTrack } from "../../../../../../tooling/test-runner/src/support/motions/preparedPostureTrack";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { groupClosingSpans } from "./groupClosingSpans";

describe("groupClosingSpans", () => {
  test("lists each limb's closing spans as motion ratios in start order, ties in track order", () => {
    const grouped = groupClosingSpans(
      [
        preparedLimbTrack("leftLeg", 8, 12),
        preparedPostureTrack(4, 6, ["leftLeg", "rightLeg"]),
        preparedLimbTrack("leftLeg", 4, 10),
        preparedLimbTrack("rightArm", 0, 16),
      ],
      16,
    );
    assert.deepEqual([...grouped.keys()].sort(), ["leftLeg", "rightArm", "rightLeg"]);
    // The posture's span precedes the tied limb track listed after it.
    assert.deepEqual(grouped.get("leftLeg"), [
      { start: 0.25, end: 0.375 },
      { start: 0.25, end: 0.625 },
      { start: 0.5, end: 0.75 },
    ]);
    assert.deepEqual(grouped.get("rightLeg"), [{ start: 0.25, end: 0.375 }]);
    assert.deepEqual(grouped.get("rightArm"), [{ start: 0, end: 1 }]);
  });

  test("closes nothing for a posture that does not take over or drives no limb", () => {
    const grouped = groupClosingSpans(
      [
        preparedPostureTrack(0, 1, ["leftLeg"], false),
        preparedPostureTrack(0, 1, []),
      ],
      1,
    );
    assert.equal(grouped.size, 0);
  });
});
