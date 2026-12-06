import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { AutoMovieEngineEllipticFunctions } from "../../math/AutoMovieEngineEllipticFunctions";
import { STANDARD_GRAVITY } from "../physical-gravity/STANDARD_GRAVITY";
import type { ICourseSample } from "./ICourseSample";
import { prepareSwing } from "./prepareSwing";

describe("prepareSwing", () => {
  const g: number = STANDARD_GRAVITY;
  const energy = (s: ICourseSample): number => (s.vx * s.vx + s.vy * s.vy) / 2 + g * s.y;

  test("lasts half the finite-amplitude period 2K(sin²(θ/2))/ω from rest", () => {
    const arm: number = 1.5;
    const angle: number = Math.PI / 4;
    const swing = prepareSwing(arm, angle, 0);
    const m: number = Math.sin(angle / 2) ** 2;
    assert.ok(nclose(swing.end, (2 * AutoMovieEngineEllipticFunctions.firstKind(1 - m)) / Math.sqrt(g / arm), 1e-14));
    const ready = swing.at(0);
    assert.ok(nclose(ready.x, -arm * Math.sin(angle), 1e-15) && ready.vx === 0 && ready.vy === 0);
    const top = swing.at(swing.end);
    assert.ok(nclose(top.x, arm * Math.sin(angle), 1e-9));
    assert.ok(nclose(Math.hypot(top.vx, top.vy), 0, 1e-7));
    const bottom = swing.at(swing.end / 2);
    assert.ok(nclose(bottom.x, 0, 1e-12) && nclose(bottom.y, -arm, 1e-12));
  });

  test("conserves energy and reaches the opposite endpoint at the incoming speed", () => {
    for (const rate of [1.2, 6]) {
      const arm: number = 1;
      const angle: number = Math.PI / 6;
      const swing = prepareSwing(arm, angle, rate);
      const start: number = energy(swing.at(0));
      for (let i: number = 1; i <= 8; ++i)
        assert.ok(nclose(energy(swing.at((swing.end * i) / 8)), start, 1e-9), `${rate} ${i}`);
      const release = swing.at(swing.end);
      assert.ok(nclose(release.x, arm * Math.sin(angle), 1e-3), `${rate}`);
      assert.ok(nclose(release.y, -arm * Math.cos(angle), 1e-3), `${rate}`);
      assert.ok(release.vy > 0);
    }
  });
});
