import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareAcceleration } from "./prepareAcceleration";

describe("prepareAcceleration", () => {
  test("recovers a cubic path's second derivative exactly at every knot", () => {
    const h: number = 0.5;
    const count: number = 4;
    const at = (t: number) => ({ x: t * t * t, y: 2 * t * t - t, z: 1 });
    const points = Array.from({ length: count + 1 }, (_, k: number) => at(k * h));
    const acceleration = prepareAcceleration(count, h)(points);
    for (let k: number = 0; k <= count; ++k) {
      const a = acceleration(k);
      assert.ok(nclose(a.x, 6 * k * h, 1e-12), `${k}`);
      assert.ok(nclose(a.y, 4, 1e-12), `${k}`);
      assert.ok(nclose(a.z, 0, 1e-12), `${k}`);
    }
  });
});
