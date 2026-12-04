import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_kinematics_box_swivels(): void {
  const basis: IAutoMovieJointAxes = {
    flexion: { x: 1, y: 0, z: 0 },
    abduction: { x: 0, y: 0, z: 1 },
    twist: { x: 0, y: 1, z: 0 },
  };
  function rotation(swivel: number): IAutoMovieQuaternion {
    const h: number = (swivel * Math.PI) / 360;
    return { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) };
  }
  const box: IAutoMovieJointConstraint = {
    flexion: { min: -10, max: 10 },
    abduction: { min: -10, max: 10 },
    twist: { min: -30, max: 30 },
  };

  // 1.
  const refused = AutoMovieEngineKinematics.prepareBoxExcludedSwivels({
    basis,
    constraint: box,
  })(rotation);
  assert.deepEqual([refused(60, 120), refused(-10, 10)], [true, false], "refused");
  const feasible = AutoMovieEngineKinematics.prepareHingedSwivelFeasible({
    basis,
    constraint: box,
  })(rotation);
  assert.ok(
    feasible !== "all" &&
    feasible.length === 1 &&
    Math.abs(feasible[0]!.from - 330) <= 0.05 &&
    Math.abs(feasible[0]!.to - 390) <= 0.05,
    "feasible",
  );

  // 2.
  const neutral: number[] | null =
    AutoMovieEngineKinematics.prepareImmobileAxisSwivels({
      basis,
      constraint: { ...box, twist: null },
    })(rotation);
  const sorted: number[] = (neutral ?? [])
    .slice()
    .sort((a: number, b: number): number => a - b);
  assert.ok(
    sorted.length === 2 &&
    Math.abs(sorted[0]!) <= 1e-9 &&
    Math.abs(sorted[1]! - 180) <= 1e-9,
    "neutral",
  );

  // 3.
  assert.deepEqual(
    AutoMovieEngineKinematics.prepareBoxExcludedSwivels({
    basis,
    constraint: null,
})(rotation)(0, 360),
    false,
    "free refuses nothing",
  );
  assert.deepEqual(
    AutoMovieEngineKinematics.prepareHingedSwivelFeasible({
    basis,
    constraint: null,
})(rotation),
    "all",
    "free feasible",
  );
  assert.deepEqual(
    [
    AutoMovieEngineKinematics.prepareImmobileAxisSwivels({
        basis,
        constraint: null,
    })(rotation),
    AutoMovieEngineKinematics.prepareBoxLeastSwivels({
        basis,
        constraint: null,
    })(rotation),
],
    [null, null],
    "no analysis",
  );
}
