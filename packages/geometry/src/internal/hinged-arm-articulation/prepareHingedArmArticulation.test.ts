import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieHingedArticulation, IAutoMovieHingedArmSwivel, IAutoMovieHingedChainGeometry, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { prepareHingedArmArticulation } from "./prepareHingedArmArticulation";

const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const multiply = AutoMovieGeometryQuaternion.multiply;
const prepareHingedArmSwivel = AutoMovieGeometryKinematicsOperations.prepareHingedArmSwivel;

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
  const localEnd = rotateVector(
    lower,
    geometry.endOffset,
  );
  const placed = multiply(
    geometry.upper.worldRotation,
    upper,
  );
  const swung = rotateVector(placed, {
    x: geometry.midOffset.x + localEnd.x,
    y: geometry.midOffset.y + localEnd.y,
    z: geometry.midOffset.z + localEnd.z,
  });
  const root = geometry.upper.worldPosition;
  return { x: root.x + swung.x, y: root.y + swung.y, z: root.z + swung.z };
}

function target(): IAutoMovieHingedArmSwivel.IPreparedTarget {
  const geometry = chain();
  return prepareHingedArmSwivel(geometry)(geometry.upper).target(geometry.target, {
    min: 0,
    max: Math.PI,
  });
}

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
    const solve = prepareHingedArmArticulation({});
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
    const place = prepareHingedArmArticulation({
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
    const solve = prepareHingedArmArticulation({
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
    const bind = prepareHingedArmSwivel(geometry)(geometry.upper);
    const angle = { min: 0, max: Math.PI };
    const solve = prepareHingedArmArticulation({});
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
    const fit = prepareHingedArmArticulation({});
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

  test("bounded cutoff skips brackets above the cutoff and returns exact legal optima below it", () => {
    const prepared = target();
    const fit = prepareHingedArmArticulation({});
    const lowerBound = (lo: number, hi: number): number => {
      let min = Infinity;
      for (let v = lo; v <= hi; v += 1) {
        const d = ((v - 75 + 540) % 360) - 180;
        min = Math.min(min, 10 + d * d);
      }
      return min;
    };
    let prunedScores = 0;
    const pruned = fit({
      prepared,
      bound: () => lowerBound,
      cutoff: 5,
      score: (_upper, _lower, angle) => {
        ++prunedScores;
        const d = ((angle - 75 + 540) % 360) - 180;
        return { overshoot: 0, deviation: 10 + d * d };
      },
    });
    assert.equal(pruned, null);
    assert.equal(prunedScores, 0);

    let fullScores = 0;
    const full = fit({
      prepared,
      bound: () => lowerBound,
      score: (_upper, _lower, angle) => {
        ++fullScores;
        const d = ((angle - 75 + 540) % 360) - 180;
        return { overshoot: 0, deviation: 10 + d * d };
      },
    });
    let boundedScores = 0;
    const bounded = fit({
      prepared,
      bound: () => lowerBound,
      cutoff: 15,
      score: (_upper, _lower, angle) => {
        ++boundedScores;
        const d = ((angle - 75 + 540) % 360) - 180;
        return { overshoot: 0, deviation: 10 + d * d };
      },
    });
    assert.ok(full && bounded);
    near(bounded.swivel, full.swivel);
    near(bounded.deviation, full.deviation);
    assert.ok(
      boundedScores <= fullScores,
      `${boundedScores} bounded vs ${fullScores} full scores`,
    );
  });
});
