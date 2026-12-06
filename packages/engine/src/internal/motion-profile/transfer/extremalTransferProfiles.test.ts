import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineMotionProfile as Profile } from "../../../motion/AutoMovieEngineMotionProfile";
import { extremalTransferProfiles } from "./extremalTransferProfiles";

function joint(from: Profile.ITransferState, to: Profile.ITransferState): Profile.ITransferJoint {
  return { from, to, rate: 2, acceleration: 1, jerk: 1 };
}

describe("extremalTransferProfiles", () => {
  test("matches the double-S closed form for a rest-to-rest move that reaches every cap: 2 Ta + cruise = 8 s", () => {
    const profiles = extremalTransferProfiles(joint({ value: 0, rate: 0, acceleration: 0 }, { value: 10, rate: 0, acceleration: 0 }));
    assert.equal(profiles.length, 1);
    assert.ok(Math.abs(profiles[0]!.end - 8) < 1e-12);
  });

  test("matches 2 Ta with a (Ta - Tj) Ta = D for a move that reaches the acceleration cap but no cruise", () => {
    const profiles = extremalTransferProfiles(joint({ value: 0, rate: 0, acceleration: 0 }, { value: 4, rate: 0, acceleration: 0 }));
    assert.equal(profiles.length, 1);
    assert.ok(Math.abs(profiles[0]!.end - (1 + Math.sqrt(17))) < 1e-9);
  });

  test("mirrors the time of a move in the negative direction", () => {
    const profiles = extremalTransferProfiles(joint({ value: 3, rate: 0, acceleration: 0 }, { value: -7, rate: 0, acceleration: 0 }));
    assert.ok(Math.abs(profiles[0]!.end - 8) < 1e-12);
    assert.equal(profiles[0]!.direction, -1);
  });

  test("lands every profile on the moving boundary states within the caps", () => {
    const from: Profile.ITransferState = { value: 0, rate: 1.5, acceleration: -0.5 };
    const to: Profile.ITransferState = { value: 1, rate: -0.5, acceleration: 0.25 };
    const profiles = extremalTransferProfiles(joint(from, to));
    assert.ok(profiles.length > 0);
    for (const profile of profiles) {
      const end = profile.at(profile.end * (1 - 1e-12));
      assert.ok(Math.abs(end.value - to.value) < 1e-8);
      assert.ok(Math.abs(end.rate - to.rate) < 1e-8);
      for (let k = 1; k < 64; ++k) {
        const state = profile.at((profile.end * k) / 64);
        assert.ok(Math.abs(state.rate) <= 2 + 1e-9 && Math.abs(state.acceleration) <= 1 + 1e-9);
      }
    }
  });
});
