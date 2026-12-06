import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePeristalticWave } from "./preparePeristalticWave";

describe("preparePeristalticWave", (): void => {
  test("shortens links by 1 - (strain/2)(1 - cos Δφ) and accumulates link-start axial rates", (): void => {
    // Two links of rest length 2 m each: distances = [0, 2, 4], midpoints at 1 and 3.
    const prepared = preparePeristalticWave([0, 2, 4], 0.4, {
      speed: 2,
      omega: 4,
      spatial: (d: number): number => (d - 1) * (Math.PI / 2),
      temporal: (t: number): number => 4 * t,
    });
    assert.equal(prepared.success, true);
    if (!prepared.success) return;

    assert.equal(prepared.value.speed, 2);
    assert.equal(prepared.value.advance, 0);

    // At t = 0 -> temporal phase = 0:
    // Link 0 spatial phase = 0 -> ratio(0) = 1 -> frame 1 sits at z = -2, rate[1].z = 0.
    // Link 1 spatial phase = pi -> ratio(-pi) = 1 - 0.2*(1 - (-1)) = 0.6.
    const stretches0 = prepared.value.stretch(0);
    assert.ok(Math.abs(stretches0[0]! - 1) <= 1e-15);
    assert.ok(Math.abs(stretches0[1]! - 0.6) <= 1e-15);

    const frames0 = prepared.value.at(0);
    assert.equal(frames0.length, 2);
    assert.equal(frames0[0]!.position.z, 0);
    assert.ok(Math.abs(frames0[1]!.position.z + 2) <= 1e-15);

    // At t = pi / 8 -> temporal phase = pi / 2:
    // Link 0 Δφ = pi / 2 -> ratio = 1 - 0.2 = 0.8 -> frame 1 sits at z = -1.6,
    // and rate[1].z = length * (omega / 2) * strain * sin(pi / 2) = 2 * 2 * 0.4 * 1 = 1.6 m/s.
    const tQuarter: number = Math.PI / 8;
    assert.ok(Math.abs(prepared.value.at(tQuarter)[1]!.position.z + 1.6) <= 1e-15);
    const rates = prepared.value.rate(tQuarter);
    assert.equal(rates[0]!.z, 0);
    assert.ok(Math.abs(rates[1]!.z - 1.6) <= 1e-15);
  });

  test("refuses full-collapse strain that leaves zero shortened link length or overflowing rates", (): void => {
    const collapsed = preparePeristalticWave([1, 2, 3], 1, {
      speed: 1,
      omega: 1,
      spatial: () => 0,
      temporal: () => 0,
    });
    assert.equal(collapsed.success, false);

    const overflowed = preparePeristalticWave([0, 1e200, 2e200], 0.5, {
      speed: 1,
      omega: 1e200,
      spatial: () => 0,
      temporal: () => 0,
    });
    assert.equal(overflowed.success, false);
  });
});
