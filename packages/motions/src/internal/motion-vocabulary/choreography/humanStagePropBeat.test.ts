import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanStagePropBeat } from "./humanStagePropBeat";

describe("humanStagePropBeat", () => {
  test("closes periodic loops on figureEight and overheadCircle and distinguishes offset and linked marks", () => {
    for (const loop of ["figureEight", "overheadCircle"] as const) {
      const beat = humanStagePropBeat(loop);
      assert.equal(beat.mark, "tip");
      assert.ok(beat.duration > 1);
      const start = beat.sample(0);
      const finish = beat.sample(1);
      for (let i: number = 0; i < 3; ++i) {
        assert.ok(nclose(start.grip[i]!, finish.grip[i]!, 1e-12));
        assert.ok(nclose(start.axis[i]!, finish.axis[i]!, 1e-12));
        assert.ok(nclose(start.roll[i]!, finish.roll[i]!, 1e-12));
      }
    }

    const offset = humanStagePropBeat("offset");
    const linked = humanStagePropBeat("linked");
    assert.equal(offset.mark, "face");
    assert.equal(linked.mark, "link");
    assert.deepEqual(offset.sample(0.35), linked.sample(0.35));

    assert.equal(humanStagePropBeat("block").mark, "face");
    assert.equal(humanStagePropBeat("yield").mark, "face");
    assert.equal(humanStagePropBeat("boss").mark, "boss");
    assert.equal(humanStagePropBeat("rim").mark, "rim");
  });
});
