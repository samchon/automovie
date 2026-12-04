import type {
  IAutoMovieHingedArticulation,
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedChainGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit";
import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
} from "../index";

const SWIVEL = AutoMovieEngineHingedArmSwivel;
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const REST: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function chain(): IAutoMovieHingedChainGeometry {
  return {
    upper: { worldPosition: { ...ORIGIN }, worldRotation: { ...REST } },
    midOffset: { x: 0, y: -1, z: 0 },
    midRest: { ...REST },
    endOffset: { x: 0, y: -1, z: 0 },
    hinge: { x: 1, y: 0, z: 0 },
    target: { x: 0, y: -1, z: -1 },
  };
}

function near(actual: number, expected: number, tolerance = 1e-12): void {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `received ${actual}, expected ${expected}`,
  );
}

function endpoint(
  geometry: IAutoMovieHingedChainGeometry,
  upper: IAutoMovieQuaternion,
  lower: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  const localEnd = AutoMovieEngineQuaternion.rotateVector(
    lower,
    geometry.endOffset,
  );
  const placed = AutoMovieEngineQuaternion.multiply(
    geometry.upper.worldRotation,
    upper,
  );
  const swung = AutoMovieEngineQuaternion.rotateVector(placed, {
    x: geometry.midOffset.x + localEnd.x,
    y: geometry.midOffset.y + localEnd.y,
    z: geometry.midOffset.z + localEnd.z,
  });
  const root = geometry.upper.worldPosition;
  return { x: root.x + swung.x, y: root.y + swung.y, z: root.z + swung.z };
}

function target(): IAutoMovieHingedArmSwivel.IPreparedTarget {
  const geometry = chain();
  return SWIVEL.prepare(geometry)(geometry.upper).target(geometry.target, {
    min: 0,
    max: Math.PI,
  });
}

describe("AutoMovieEngineHingedArmSwivel", () => {
  test("holds the same bent endpoint on both hinge branches during a swivel", () => {
    const geometry = chain();
    const bind = SWIVEL.prepare(geometry)(geometry.upper);
    const goal = bind.target(geometry.target);
    const branches = goal.branches();
    assert.ok(branches);
    assert.equal(branches.length, 2);
    const angles = branches.map(({ theta }) => theta).sort((a, b) => a - b);
    near(angles[0]!, -Math.PI / 2);
    near(angles[1]!, Math.PI / 2);
    const read = SWIVEL.prepareRead(geometry);
    for (const { theta, shortfall } of branches) {
      assert.equal(shortfall, 0);
      const { upper, lower } = goal.pose(theta)(200);
      const at = endpoint(geometry, upper, lower);
      near(at.x, 0);
      near(at.y, -1);
      near(at.z, -1);
      near(read(geometry.upper, geometry.target, upper, theta), -160, 1e-9);
    }
    const restricted = bind
      .target(geometry.target, { min: 0, max: Math.PI / 4 })
      .branches();
    assert.ok(restricted && restricted.length === 2);
    const [straight, bent] = restricted.sort((a, b) => a.theta - b.theta);
    near(straight!.theta, 0);
    near(bent!.theta, Math.PI / 4);
    // The radius of the two unit links at each stop exceeds the target distance.
    near(straight!.shortfall, 2 - Math.SQRT2);
    near(bent!.shortfall, Math.sqrt(2 + Math.SQRT2) - Math.SQRT2);
  });

  test("snapshots link and target geometry and reports reach shortfall", () => {
    const geometry = chain();
    const bind = SWIVEL.prepare(geometry)(geometry.upper);
    const goal = bind.target(geometry.target);
    geometry.midOffset.y = 0;
    geometry.upper.worldPosition.x = 8;
    geometry.target.y = 10;
    assert.equal(goal.branches()?.length, 2);
    const far = bind.target({ x: 0, y: -5, z: 0 });
    assert.deepEqual(far.branches(), [{ theta: 0, shortfall: 3 }]);
    assert.deepEqual(bind.target({ x: 0, y: -2, z: 0 }).branches(), [
      { theta: 0, shortfall: 0 },
    ]);
    assert.equal(bind.target(ORIGIN).branches(), null);
    assert.equal(
      SWIVEL.prepare(geometry)(geometry.upper)
        .target(geometry.target)
        .branches(),
      null,
    );
    assert.equal(
      AutoMovieEngineKinematics.prepareHingedArmArticulation({})({
        prepared: far,
        score: () => ({ overshoot: 0, deviation: 0 }),
      })?.shortfall,
      3,
    );
  });

  test("uses the perpendicular natural pole and refuses collinear or coincident inputs", () => {
    const head: IAutoMovieVector3 = { x: 0, y: 0.3, z: 0 };
    for (const x of [-0.3, 0.3]) {
      const natural = SWIVEL.natural(ORIGIN, { x, y: 0, z: 0.4 }, head);
      assert.ok(natural);
      near(natural.x, 0);
      near(natural.y, -0.3);
      near(natural.z, 0);
    }
    const ahead = { x: 0, y: 0, z: 0.5 };
    assert.equal(SWIVEL.natural(ORIGIN, ahead, { x: 0, y: 0, z: 0.25 }), null);
    assert.equal(SWIVEL.natural(ORIGIN, ORIGIN, head), null);
  });

  test("selects the nearest admissible swivel and softens only the outer reach", () => {
    const nearest = SWIVEL.prepareNearestAdmissible([{ from: 0, to: 90 }]);
    assert.equal(nearest(30), 30);
    assert.equal(nearest(120), 90);
    assert.equal(
      SWIVEL.prepareNearestAdmissible([{ from: 350, to: 370 }])(-5),
      355,
    );
    assert.equal(SWIVEL.prepareNearestAdmissible([])(0), null);
    const soften = SWIVEL.prepareSoften(1, 1, 0.9);
    const nearGoal = { x: 0, y: 1.5, z: 0 };
    assert.deepEqual(soften(ORIGIN, nearGoal), nearGoal);
    const far = soften(ORIGIN, { x: 0, y: 0, z: 1.9 });
    near(far.x, 0);
    near(far.y, 0);
    near(far.z, 1.8 + 0.2 * (1 - 81 / 3.5 ** 4));
  });
});

describe("prepareHingedArmArticulation", () => {
  test("honors a placed pole and limits a continuation to its stated bracket", () => {
    const prepared = target();
    const score = (
      _upper: IAutoMovieQuaternion,
      _lower: IAutoMovieQuaternion,
      swivel: number,
    ) => ({
      overshoot: 0,
      deviation: (((swivel + 170) % 360) - 180) ** 2,
    });
    const solve = AutoMovieEngineKinematics.prepareHingedArmArticulation({});
    const cold = solve({ prepared, score });
    assert.ok(cold);
    near(cold.swivel, 10, 0.02);
    for (const [seed, steps, expected] of [
      [0, undefined, 1],
      [0, 1, 1],
      [0, 4, 4],
      [0, 20, 10],
      [20, 4, 16],
    ] as const) {
      const continued: IAutoMovieHingedArticulation | null = solve({
        prepared,
        score,
        near: { branch: cold.branch, swivel: seed, tolerance: 0.01, steps },
      });
      assert.ok(continued);
      near(continued.swivel, expected, 0.02);
      assert.equal(continued.branch, cold.branch);
    }
    const place = AutoMovieEngineKinematics.prepareHingedArmArticulation({
      placed: true,
    });
    for (const pole of [0, 45, 150]) {
      const result = place({ prepared, score, pole: () => pole });
      assert.ok(result);
      near(result.swivel, pole);
      assert.equal(result.shortfall, 0);
    }
    const continuation = place({
      prepared,
      score,
      pole: () => 0,
      near: { branch: cold.branch, swivel: 0, tolerance: 0.01 },
    });
    assert.equal(continuation?.shortfall, 0);
  });

  test("orders bounded candidate scores and restores excluded arcs when all candidates fail", () => {
    const prepared = target();
    const solve = AutoMovieEngineKinematics.prepareHingedArmArticulation({
      tie: 1,
    });
    const lowerBound = (lo: number, hi: number): number =>
      Math.min(
        1.25 + Math.max(0, 40 - hi, lo - 42),
        1.5 + Math.max(0, 200 - hi, lo - 202),
      );
    let bounds = 0;
    let scores = 0;
    const result = solve({
      prepared,
      bound: () => (lo, hi) => {
        ++bounds;
        return lowerBound(lo, hi);
      },
      score: (_upper, _lower, angle) => {
        ++scores;
        return {
          overshoot: 0,
          deviation: lowerBound(angle, angle),
          tiebreak: () => (angle >= 190 && angle <= 215 ? 0 : 1),
        };
      },
    });
    assert.deepEqual(
      [result?.swivel, result?.deviation, result?.second],
      [200, 1.5, 0],
    );
    assert.ok(bounds < 360, `${bounds} interval bounds`);
    assert.ok(scores < 360, `${scores} exact scores`);
    for (const [outside, swivel, overshoot] of [
      [0, 40, 0],
      [2, 200, 1],
    ] as const) {
      const pose = solve({
        prepared,
        bound: () => lowerBound,
        excluded: () => (lo, hi) => lo >= 190 && hi <= 215,
        score: (_upper, _lower, v) => ({
          overshoot: v >= 190 && v <= 215 ? 1 : outside,
          deviation: lowerBound(v, v),
        }),
      });
      assert.deepEqual([pose?.swivel, pose?.overshoot], [swivel, overshoot]);
    }
    const seed = 180.5;
    const incumbent = solve({
      prepared,
      incumbent: { branch: 0, swivel: seed },
      bound: () => (lo, hi) =>
        lo <= seed && hi >= seed ? 0 : lowerBound(lo, hi),
      score: (_upper, _lower, v) => ({
        overshoot: 0,
        deviation: v === seed ? 0 : lowerBound(v, v),
        tiebreak: () => (v >= 190 && v <= 215 ? 0 : 1),
      }),
    });
    assert.deepEqual([incumbent?.swivel, incumbent?.deviation], [200, 1.5]);
  });

  test("reaches a turned root's target even when all swivels violate the score", () => {
    const geometry = chain();
    geometry.upper.worldPosition = { x: 2, y: 1, z: 3 };
    geometry.upper.worldRotation = {
      x: 0,
      y: Math.SQRT1_2,
      z: 0,
      w: Math.SQRT1_2,
    };
    const bind = SWIVEL.prepare(geometry)(geometry.upper);
    const angle = { min: 0, max: Math.PI };
    const solve = AutoMovieEngineKinematics.prepareHingedArmArticulation({});
    const score = () => ({ overshoot: 2, deviation: 0 });
    for (const bound of [undefined, () => () => 0]) {
      const result = solve({
        prepared: bind.target({ x: 1, y: 0, z: 3 }, angle),
        score,
        excluded: () => () => true,
        bound,
      });
      assert.ok(result);
      assert.equal(result.overshoot, 2);
      near(result.shortfall, 0);
      const at = endpoint(geometry, result.upper, result.lower);
      near(at.x, 1);
      near(at.y, 0);
      near(at.z, 3);
    }
    assert.equal(
      solve({
        prepared: bind.target(geometry.upper.worldPosition, angle),
        score,
      }),
      null,
    );
  });

  test("skips reading a certified zero overshoot while finding the legal minimum", () => {
    let reads = 0;
    let candidates = 0;
    const fit = AutoMovieEngineKinematics.prepareHingedArmArticulation({});
    const result = fit({
      prepared: target(),
      score: (_upper, _lower, angle) => {
        ++candidates;
        return {
          positive: () => false,
          floor: 0,
          deviation: (angle - 45) ** 2,
          get overshoot(): number {
            ++reads;
            return 0;
          },
        };
      },
    });
    assert.ok(result);
    near(result.swivel, 45);
    assert.equal(result.overshoot, 0);
    assert.ok(
      reads < candidates,
      `${reads} overshoot reads for ${candidates} scored candidates`,
    );
  });
});
