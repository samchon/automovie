import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ISoftBodyEdge } from "../soft-body-lattice/ISoftBodyEdge";
import { prepareHeldSoftBodyLoads } from "./prepareHeldSoftBodyLoads";

/** One unit edge between particles 0 and 1, listed from both ends. */
const pair: ISoftBodyEdge[][] = [
  [{ at: 1, slot: 1, other: 1, rest: 1, family: 0 }],
  [{ at: 0, slot: 12, other: 0, rest: 1, family: 0 }],
];

/** Lambda 1 / 2 on the edge's slot 1, read at dt = 1 / 2 (scale 4). */
function edgeLambda(): Float64Array {
  const lambda: Float64Array = new Float64Array(24);
  lambda[1] = -0.5;
  return lambda;
}

test("pulls a held particle along its edge by lambda / dt^2", () => {
  // f = -0.5 * 4 / 2 = -1 and d = x0 - x1 = (-2, 0, 0), so the pull is +2 x.
  const loads: readonly (IAutoMovieVector3 | undefined)[] =
    prepareHeldSoftBodyLoads(pair, 0.5, [])({
      position: Float64Array.from([0, 0, 0, 2, 0, 0]),
      inverseMass: Float64Array.from([0, 1]),
      lambda: edgeLambda(),
      bendLambda: new Float64Array(0),
    });
  assert.deepEqual(loads, [{ x: 2, y: 0, z: 0 }]);
});

test("loads the held end when it is the edge's second particle", () => {
  // The pull on k is -f d = -(-1)(-2, 0, 0) = (-2, 0, 0).
  const loads: readonly (IAutoMovieVector3 | undefined)[] =
    prepareHeldSoftBodyLoads(pair, 0.5, [])({
      position: Float64Array.from([0, 0, 0, 2, 0, 0]),
      inverseMass: Float64Array.from([1, 0]),
      lambda: edgeLambda(),
      bendLambda: new Float64Array(0),
    });
  assert.equal(loads.length, 2);
  assert.equal(0 in loads, false);
  assert.deepEqual(loads[1], { x: -2, y: 0, z: 0 });
});

test("loads nothing for an edge wholly free, wholly held or of zero length", () => {
  const read = prepareHeldSoftBodyLoads(pair, 0.5, []);
  for (const [inverseMass, position] of [
    [[1, 1], [0, 0, 0, 2, 0, 0]],
    [[0, 0], [0, 0, 0, 2, 0, 0]],
    [[0, 1], [1, 1, 1, 1, 1, 1]],
  ] as const)
    assert.deepEqual(
      read({
        position: Float64Array.from(position),
        inverseMass: Float64Array.from(inverseMass),
        lambda: edgeLambda(),
        bendLambda: new Float64Array(0),
      }),
      [],
    );
});

test("pulls a tether's root toward its pulled particle", () => {
  // f = -(0.25 * 4) / 2 = -1 / 2 and d = x1 - x0 = (0, 2, 0): pull (0, -1, 0).
  const loads: readonly (IAutoMovieVector3 | undefined)[] =
    prepareHeldSoftBodyLoads([[], []], 0.5, [])({
      position: Float64Array.from([0, 0, 0, 0, 2, 0]),
      inverseMass: Float64Array.from([0, 1]),
      lambda: new Float64Array(24),
      tethers: {
        root: Int32Array.from([-1, 0]),
        lambda: Float64Array.from([0, 0.25]),
      },
      bendLambda: new Float64Array(0),
    });
  assert.deepEqual(loads, [{ x: 0, y: -1, z: 0 }]);
});

test("skips a tether that is unrooted, held or untouched", () => {
  const read = prepareHeldSoftBodyLoads([[], []], 0.5, []);
  for (const [root, inverseMass, lambda] of [
    [[-1, -1], [0, 1], [0, 0.25]],
    [[-1, 0], [0, 0], [0, 0.25]],
    [[-1, 0], [0, 1], [0, 0]],
  ] as const)
    assert.deepEqual(
      read({
        position: Float64Array.from([0, 0, 0, 0, 2, 0]),
        inverseMass: Float64Array.from(inverseMass),
        lambda: new Float64Array(24),
        tethers: {
          root: Int32Array.from(root),
          lambda: Float64Array.from(lambda),
        },
        bendLambda: new Float64Array(0),
      }),
      [],
    );
});

/**
 * A right-angle hinge on the edge x0 = 0, x1 = (1, 0, 0), with x2 = (0, 1, 0)
 * and x3 = (0, 0, 1). With e = (1, 0, 0), n1 = (x2 - x0) x (x2 - x1) = (0, 0,
 * 1) and n2 = (x3 - x1) x (x3 - x0) = (0, 1, 0), both of unit length, the
 * gradient on x2 is |e| n1 = (0, 0, 1).
 */
const hinge: Float64Array = Float64Array.from([
  0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1,
]);

test("pulls a held bend vertex along its dihedral gradient by lambda / dt^2", () => {
  // f = 0.5 * 4 = 2 on x2's gradient (0, 0, 1).
  const loads: readonly (IAutoMovieVector3 | undefined)[] =
    prepareHeldSoftBodyLoads([[], [], [], []], 0.5, [0, 1, 2, 3])({
      position: hinge,
      inverseMass: Float64Array.from([1, 1, 0, 1]),
      lambda: new Float64Array(48),
      bendLambda: Float64Array.from([0.5]),
    });
  assert.equal(loads.length, 3);
  assert.equal(0 in loads, false);
  assert.equal(1 in loads, false);
  assert.deepEqual(loads[2], { x: 0, y: 0, z: 2 });
});

test("skips a bend wholly held, wholly free or without a multiplier", () => {
  const read = prepareHeldSoftBodyLoads([[], [], [], []], 0.5, [0, 1, 2, 3]);
  for (const [inverseMass, bendLambda] of [
    [[0, 0, 0, 0], 0.5],
    [[1, 1, 1, 1], 0.5],
    [[1, 1, 0, 1], 0],
  ] as const)
    assert.deepEqual(
      read({
        position: hinge,
        inverseMass: Float64Array.from(inverseMass),
        lambda: new Float64Array(48),
        bendLambda: Float64Array.from([bendLambda]),
      }),
      [],
    );
});

test("sums the loads that meet on one held particle", () => {
  // The edge pulls particle 0 by (2, 0, 0), and particle 2's tether, 2 m
  // above, pulls its root 0 by (0, -1, 0).
  const loads: readonly (IAutoMovieVector3 | undefined)[] =
    prepareHeldSoftBodyLoads([...pair, []], 0.5, [])({
      position: Float64Array.from([0, 0, 0, 2, 0, 0, 0, 2, 0]),
      inverseMass: Float64Array.from([0, 1, 1]),
      lambda: edgeLambda(),
      tethers: {
        root: Int32Array.from([-1, -1, 0]),
        lambda: Float64Array.from([0, 0, 0.25]),
      },
      bendLambda: new Float64Array(0),
    });
  assert.deepEqual(loads, [{ x: 2, y: -1, z: 0 }]);
});
