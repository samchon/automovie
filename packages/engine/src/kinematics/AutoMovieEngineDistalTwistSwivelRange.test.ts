import type {
  IAutoMovieJointConstraint,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit";
import {
  AutoMovieEngineDefaultJointAxes,
  AutoMovieEngineDistalTwistSwivelRange,
  AutoMovieEngineKinematics,
} from "../index";

describe("swivel limits", () => {
  test("extracts wraparound distal-twist intervals and observes the clinical sign", () => {
    const circle: Omit<AutoMovieEngineDistalTwistSwivelRange.IProps, "range"> =
      {
        axis: { x: 1, y: 0, z: 0 },
        normal: { x: 0, y: 1, z: 0 },
        ahead: { x: 0, y: 0, z: 1 },
      };
    const along = (degrees: number): IAutoMovieVector3 => ({
      x: 0,
      y: Math.sin((degrees * Math.PI) / 180),
      z: Math.cos((degrees * Math.PI) / 180),
    });
    const range = AutoMovieEngineDistalTwistSwivelRange.prepare({
      ...circle,
      range: [-30, 30],
    })(along);
    assert.deepEqual([0, 29, 331, 31, 329, 180].map(range.admits), [
      true,
      true,
      true,
      false,
      false,
      false,
    ]);
    for (const boundary of [30, 330])
      assert.ok(
        range.breaks.some((value) => Math.abs(value - boundary) <= 1e-9),
      );
    const miss = range.miss([-10, 10], 1);
    assert.equal(miss(0, 2), 0);
    assert.ok(miss(100, 102) > 0);
    const positive = AutoMovieEngineDistalTwistSwivelRange.prepare({
      ...circle,
      range: [0, 30],
    })(along);
    assert.deepEqual([-20, 20, -45].map(positive.admits), [true, false, false]);
  });

  test("certifies a box's forbidden arcs and returns the wrapped feasible interval", () => {
    const box: IAutoMovieJointConstraint = {
      flexion: { min: -10, max: 10 },
      abduction: { min: -10, max: 10 },
      twist: { min: -30, max: 30 },
    };
    const yaw = (angle: number): IAutoMovieQuaternion => ({
      x: 0,
      y: Math.sin((angle * Math.PI) / 360),
      z: 0,
      w: Math.cos((angle * Math.PI) / 360),
    });
    const basis = AutoMovieEngineDefaultJointAxes;
    const K = AutoMovieEngineKinematics;
    const blocked = K.prepareBoxExcludedSwivels({ basis, constraint: box })(
      yaw,
    );
    assert.equal(blocked(60, 120), true);
    assert.equal(blocked(-10, 10), false);
    const admissible = K.prepareHingedSwivelFeasible({
      basis,
      constraint: box,
    })(yaw);
    assert.ok(admissible !== "all" && admissible.length === 1);
    assert.ok(Math.abs(admissible[0]!.from - 330) <= 0.05);
    assert.ok(Math.abs(admissible[0]!.to - 390) <= 0.05);
    const aligned = K.prepareImmobileAxisSwivels({
      basis,
      constraint: { ...box, twist: null },
    })(yaw);
    assert.ok(aligned !== null);
    assert.deepEqual(
      aligned.map((angle) => Math.round(angle)).sort((a, b) => a - b),
      [0, 180],
    );
    const free = { basis, constraint: null };
    assert.equal(K.prepareBoxExcludedSwivels(free)(yaw)(0, 360), false);
    assert.equal(K.prepareHingedSwivelFeasible(free)(yaw), "all");
    assert.equal(K.prepareImmobileAxisSwivels(free)(yaw), null);
    assert.equal(K.prepareBoxLeastSwivels(free)(yaw), null);
  });
});
