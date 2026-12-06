import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { martialArtStanceClock } from "./martialArtStanceClock";

describe("martialArtStanceClock", () => {
  test("places ready, stroke, strokeEnd, relax, and end across step, shifts, and hold scaled by tempo", () => {
    // Unscaled spans: prepare=0.5, attack=0.4, follow=0.6, hold=1.0, retract=0.5 -> total 3.0 s.
    // At tempo = 1.5: ready=0.75, stroke=1.35, strokeEnd=2.25, relax=3.75, end=4.5.
    const clock = martialArtStanceClock(
      { step: 0.5, shift: [0.4, 0.6] },
      1.0,
      { tempo: 1.5, extent: 1 },
    );
    assert.ok(nclose(clock.end, 4.5, 1e-12));
    assert.ok(nclose(clock.time("ready"), 0.75, 1e-12));
    assert.ok(nclose(clock.time("stroke"), 1.35, 1e-12));
    assert.ok(nclose(clock.time("strokeEnd"), 2.25, 1e-12));
    assert.ok(nclose(clock.time("relax"), 3.75, 1e-12));
  });
});
