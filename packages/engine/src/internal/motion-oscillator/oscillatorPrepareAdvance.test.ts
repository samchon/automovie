import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { oscillatorPrepareAdvance } from "./oscillatorPrepareAdvance";

describe("oscillatorPrepareAdvance", () => {
  test("swings an undamped release as cos ωt and a launch as sin ωt / ω per axis", () => {
    const w: number = 2 * Math.PI;
    const read = oscillatorPrepareAdvance({
      frequency: 1,
      damping: 0,
      state: { value: { x: 2, y: 0, z: 0 }, rate: { x: 0, y: 3, z: 0 } },
    });
    for (const t of [0.1, 0.35, 1.7]) {
      const state = read(t);
      assert.ok(nclose(state.value.x, 2 * Math.cos(w * t), 1e-14), `${t}`);
      assert.ok(nclose(state.value.y, (3 * Math.sin(w * t)) / w, 1e-14), `${t}`);
      assert.ok(nclose(state.rate.x, -2 * w * Math.sin(w * t), 1e-13), `${t}`);
      assert.equal(state.value.z, 0);
    }
  });

  test("decays an underdamped state by the textbook solution", () => {
    // 3 Hz at ζ = 0.7 from displacement 0.4 and rate -1.5.
    const w: number = 6 * Math.PI;
    const zeta: number = 0.7;
    const wd: number = w * Math.sqrt(1 - zeta * zeta);
    const [x0, v0] = [0.4, -1.5];
    const read = oscillatorPrepareAdvance({
      frequency: 3,
      damping: zeta,
      state: { value: { x: x0, y: 0, z: 0 }, rate: { x: v0, y: 0, z: 0 } },
    });
    for (const t of [0.05, 0.2, 0.6]) {
      const decay: number = Math.exp(-zeta * w * t);
      const b: number = (v0 + zeta * w * x0) / wd;
      const x: number = decay * (x0 * Math.cos(wd * t) + b * Math.sin(wd * t));
      // d/dt of e^(-ζωt)(x0 cos ω_d t + b sin ω_d t).
      const v: number =
        decay * (-zeta * w * (x0 * Math.cos(wd * t) + b * Math.sin(wd * t)) + wd * (b * Math.cos(wd * t) - x0 * Math.sin(wd * t)));
      const state = read(t);
      assert.ok(nclose(state.value.x, x, 1e-13), `${t}: ${state.value.x} vs ${x}`);
      assert.ok(nclose(state.rate.x, v, 1e-12), `${t}: ${state.rate.x} vs ${v}`);
    }
  });

  test("launches critically damped as t·e^(−ωt) and overdamped as a difference of its real poles", () => {
    const launch = { value: { x: 0, y: 0, z: 0 }, rate: { x: 1, y: 0, z: 0 } };
    const w: number = 2 * Math.PI;
    const critical = oscillatorPrepareAdvance({ frequency: 1, damping: 1, state: launch });
    // ζ = 2: s = −ω(ζ ∓ √(ζ² − 1)).
    const s1: number = -w * (2 - Math.sqrt(3));
    const s2: number = -w * (2 + Math.sqrt(3));
    const over = oscillatorPrepareAdvance({ frequency: 1, damping: 2, state: launch });
    for (const t of [0.05, 0.3, 1.1]) {
      assert.ok(nclose(critical(t).value.x, t * Math.exp(-w * t), 1e-14), `${t}`);
      assert.ok(nclose(over(t).value.x, (Math.exp(s1 * t) - Math.exp(s2 * t)) / (s1 - s2), 1e-14), `${t}`);
    }
  });

  test("reads the same state whether a span is advanced at once or in two steps", () => {
    const start = { value: { x: 0.3, y: -0.2, z: 0.1 }, rate: { x: 1, y: 0.5, z: -2 } };
    for (const damping of [0.3, 1, 2.5]) {
      const read = oscillatorPrepareAdvance({ frequency: 1.5, damping, state: start });
      const half = read(0.25);
      const twice = oscillatorPrepareAdvance({ frequency: 1.5, damping, state: half })(0.45);
      const once = read(0.7);
      for (const axis of ["x", "y", "z"] as const) {
        assert.ok(nclose(twice.value[axis], once.value[axis], 1e-13), `${damping} ${axis}`);
        assert.ok(nclose(twice.rate[axis], once.rate[axis], 1e-12), `${damping} ${axis}`);
      }
    }
  });

  test("refuses an unreadable spring", () => {
    assert.throws(() =>
      oscillatorPrepareAdvance({ frequency: -1, damping: 0, state: { value: { x: 0, y: 0, z: 0 }, rate: { x: 0, y: 0, z: 0 } } }),
    );
  });

  test("coasts a strongly damped launch on its slow pole", () => {
    // Poles −r and −1/r at angular frequency 1: ζ = (r + 1/r)/2 cancels catastrophically in ζ − √(ζ² − 1).
    const r: number = 2 ** 28;
    const strong = { frequency: 1 / (2 * Math.PI), damping: (r + 1 / r) / 2 };
    const launch = { value: { x: 0, y: 0, z: 0 }, rate: { x: 1, y: 0, z: 0 } };
    // At t = r the fast pole has vanished: x = (e^(−t/r) − e^(−rt)) / (r − 1/r).
    const coast = oscillatorPrepareAdvance({ ...strong, state: launch })(r);
    assert.ok(nclose(coast.value.x, Math.exp(-1) / (r - 1 / r), 1e-21), `${coast.value.x}`);
  });
});
