import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readLyingOrientation } from "./readLyingOrientation";
import { writeLyingOrientation } from "./writeLyingOrientation";

describe("readLyingOrientation", () => {
  test("reads back the heading and long-axis turn a lying posture was written with", () => {
    for (const yaw of [-150, -30, 0, 45, 120])
      for (const turn of [-90, -45, 0, 60, 90, 179]) {
        const read = readLyingOrientation(writeLyingOrientation({ yaw, turn }));
        assert.ok(Math.abs(read.yaw - yaw) <= 1e-9, `yaw ${yaw}, turn ${turn}: ${read.yaw}`);
        assert.ok(Math.abs(read.turn - turn) <= 1e-9, `yaw ${yaw}, turn ${turn}: ${read.turn}`);
      }
  });
});
