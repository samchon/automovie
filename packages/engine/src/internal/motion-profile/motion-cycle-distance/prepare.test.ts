import type { IAutoMovieMotionCycle, IAutoMovieSpeedProfile } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IPrepared } from "./IPrepared";
import { prepare } from "./prepare";

function profile(phases: IAutoMovieSpeedProfile.IPhase[]): IAutoMovieSpeedProfile.IProfile {
  return {
    phases,
    stretches: [],
    start: phases[0]?.start ?? 0,
    end: phases.at(-1)?.end ?? 0,
    length: 0,
    peak: 0,
    at: (): IAutoMovieSpeedProfile.IState => ({ distance: 0, speed: 0, acceleration: 0 }),
    when: (): number => 0,
  };
}

const strides: IAutoMovieMotionCycle.IStride[] = [
  { speed: 0, length: 1 },
  { speed: 2, length: 2 },
];

describe("prepare", () => {
  test("chains each phase's turns from the turns completed before it", () => {
    const prepared: IPrepared = prepare(
      profile([
        { start: 0, end: 2, from: 0, to: 2, speed: 0, acceleration: 1, anchor: "start", stretch: 0 },
        { start: 2, end: 4, from: 2, to: 6, speed: 2, acceleration: 0, anchor: "start", stretch: 0 },
      ]),
      strides,
    );
    // Rise on L = 1 + v / 2 from 0 to 2 m/s at 1 m/s^2: 2 [v - 2 ln(1 + v / 2)] = 4 - 4 ln 2.
    const rise: number = 4 - 4 * Math.LN2;
    assert.ok(Math.abs(prepared.phases[0]!.after - rise) < 1e-15);
    assert.equal(prepared.phases[1]!.before, prepared.phases[0]!.after);
    // Cruise at 2 m/s on a 2 m stride for 2 s: 2 turns.
    assert.ok(Math.abs(prepared.total - (rise + 2)) < 1e-15);
    assert.equal(prepared.length(1), 1.5);
  });

  test("keeps the latest phase end for a cruise that ends before the phase ahead by rounding", () => {
    const prepared: IPrepared = prepare(
      profile([
        { start: 0, end: 2, from: 0, to: 2, speed: 0, acceleration: 1, anchor: "start", stretch: 0 },
        { start: 2, end: 2 - 1e-15, from: 2, to: 2, speed: 2, acceleration: 0, anchor: "start", stretch: 1 },
      ]),
      strides,
    );
    assert.equal(prepared.phases[1]!.end, 2);
  });

  test("totals nothing without a phase", () => {
    assert.equal(prepare(profile([]), strides).total, 0);
  });

  test("refuses an empty table, a row without positive length or with negative speed, and a speed that does not increase", () => {
    assert.throws(() => prepare(profile([]), []), /stride table is empty/);
    assert.throws(() => prepare(profile([]), [{ speed: 0, length: 0 }]), /row 0 needs a positive length/);
    assert.throws(() => prepare(profile([]), [{ speed: -1, length: 1 }]), /row 0 needs a positive length/);
    assert.throws(
      () => prepare(profile([]), [{ speed: 1, length: 1 }, { speed: 1, length: 2 }]),
      /row 1's speed does not increase/,
    );
  });
});
