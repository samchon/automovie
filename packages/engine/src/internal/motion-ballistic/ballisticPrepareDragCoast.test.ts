import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ballisticPrepareDragCoast } from "./ballisticPrepareDragCoast";

describe("ballisticPrepareDragCoast", (): void => {
  test("halves the speed at t = 1 / (k v0) and travels ln 2 / k by then", (): void => {
    const coast = ballisticPrepareDragCoast(4, 0.5);
    const { speed, distance } = coast(0.5);
    assert.equal(speed, 2);
    assert.equal(distance, Math.log(2) / 0.5);
  });

  test("satisfies dv/dt = -k v^2 and dx/dt = v", (): void => {
    const k: number = 0.3;
    const coast = ballisticPrepareDragCoast(7, k);
    const t: number = 1.7;
    const step: number = 1e-6;
    const ahead = coast(t + step);
    const behind = coast(t - step);
    const here = coast(t);
    assert.ok(Math.abs((ahead.speed - behind.speed) / (2 * step) + k * here.speed ** 2) <= 1e-7);
    assert.ok(Math.abs((ahead.distance - behind.distance) / (2 * step) - here.speed) <= 1e-7);
  });

  test("coasts at constant speed without drag", (): void => {
    assert.deepEqual(ballisticPrepareDragCoast(3, 0)(2), { speed: 3, distance: 6 });
  });
});
