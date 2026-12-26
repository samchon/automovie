import { nrows } from "@automovie/config";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMassMovement as Movement } from "../../services/AutoMovieKinematicsMassMovement";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { refuseStaged } from "../test/refuseStaged";

test("an untargeted release integrates only the departing trajectory", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const up = { x: 0, y: 1, z: 0 };
  const start: Movement.IState = { centre: up, velocity: zero };
  const support: Movement.IPhase = {
    phase: 0, interval: { start: 0, end: 1 }, mass: 2, applied: [], inner: null,
    contacts: [{
      moves: null,
      at: {
        relation: 0, normal: up, corners: [zero], friction: 1,
        most: null, share: null, force: null, habit: null, pull: null,
      },
    }],
  };
  const counts: number[] = [];
  for (const count of [2, 4]) {
    const coefficients: Float64Array = new Float64Array(12 * count);
    for (let i: number = 0; i < count; ++i) {
      coefficients[i * 12] = 4;
      coefficients[i * 12 + 8] = -8;
    }
    let reads: number = 0;
    const force: IAutoMovieStagedCurve = {
      kind: "place", width: 3,
      times: Float64Array.from({ length: count + 1 }, (_, i) => 1 + i / count),
      get coefficients(): Float64Array {
        ++reads;
        return coefficients;
      },
    };
    const release: Movement.IPhase = {
      ...support, phase: 2, interval: { start: 1, end: 2 }, contacts: [],
      pushes: [{ statement: 1, impulse: { x: 2, y: 8, z: 0 }, at: up }],
      applied: [{ statement: 2, force, moment: null }],
    };
    const phases: readonly Movement.IPhase[] = [
      support,
      { ...support, phase: 1, interval: { start: 1, end: 1 } },
      release,
      { ...support, phase: 3, interval: { start: 2, end: 2 } },
    ];
    for (const end of [null, { centre: { x: 0, y: 3, z: 0 }, velocity: zero }]) {
      reads = 0;
      const answer = Movement.move({
        groups: [{ phases, start, end, bodies: Int32Array.of(7), wishes: [] }],
        gravity: { x: 0, y: -8, z: 0 }, tolerance: 1e-6, holds: [],
      });
      assert.deepEqual(refuseStaged(answer).map(({ kind, segments }) => [kind, segments]), [
        ["range", ["phases", 1]], ["range", ["phases", 3]],
      ]);
      const { masses } = answer.value.groups[0]!;
      assert.deepEqual(masses.map(({ phase, load }) => [phase, load === null]), [[0, false], [2, true]]);
      const { centre } = masses[1]!;
      if (end) {
        assert.ok(nrows([evaluateStagedCurve(centre, 2)], [[0, 3, 0]], 1e-6));
        continue;
      }
      for (const t of [1, 0, 0.25, 0.75, 0.5]) {
        assert.ok(nrows([
          evaluateStagedCurve(centre, 1 + t),
          evaluateStagedCurve(centre, 1 + t, 1),
        ], [
          [t + t * t, 1 + 4 * t * (1 - t), -2 * t * t],
          [1 + 2 * t, 4 - 8 * t, -4 * t],
        ], 1e-6));
      }
      counts.push(reads);
    }
  }
  // Three force samples per piece for each of two tracks, once to lay and once to write.
  const limit: number = 3 * 2 * 2;
  assert.ok(counts[0]! <= 2 * limit && counts[1]! <= 4 * limit, String(counts));
});
