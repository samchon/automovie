import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { impulseToRecoilPush } from "./impulseToRecoilPush";

describe("impulseToRecoilPush", () => {
  it("scales the impulse magnitude into flexion", () => {
    // |(3, 4, 0)| = 5, times the gain.
    assert.deepEqual(impulseToRecoilPush({ x: 3, y: 4, z: 0 }, 2), { flexion: 10 });
    assert.deepEqual(impulseToRecoilPush({ x: 3, y: 4, z: 0 }, 0), { flexion: 0 });
  });

  it("refuses a negative gain", () => {
    assert.throws(() => impulseToRecoilPush({ x: 1, y: 0, z: 0 }, -1), /gain must be >= 0/);
  });
});
