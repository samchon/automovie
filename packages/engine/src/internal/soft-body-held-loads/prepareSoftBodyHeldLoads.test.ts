import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSoftBodyHeldLoads } from "./prepareSoftBodyHeldLoads";

/** A 2 x 1 strip whose one structural edge, slots 1 and 12, rests at 1. */
function strip(): Float64Array {
  const rest: Float64Array = new Float64Array(24).fill(-1);
  rest[1] = 1;
  rest[12] = 1;
  return rest;
}

test("reads the lattice's present edges and scales lambda by 1 / dt^2", () => {
  // dt = 1 / 2 gives scale 4: f = -0.5 * 4 / 2 = -1 on d = (-2, 0, 0).
  const lambda: Float64Array = new Float64Array(24);
  lambda[1] = -0.5;
  const loads: readonly (IAutoMovieVector3 | undefined)[] =
    prepareSoftBodyHeldLoads({
      columns: 2,
      rows: 1,
      restLength: strip(),
      dt: 0.5,
      vertices: null,
    })({
      position: Float64Array.from([0, 0, 0, 2, 0, 0]),
      inverseMass: Float64Array.from([0, 1]),
      lambda,
      bendLambda: new Float64Array(0),
    });
  assert.deepEqual(loads, [{ x: 2, y: 0, z: 0 }]);
});

test("loads nothing through an absent edge", () => {
  const lambda: Float64Array = new Float64Array(24);
  lambda[1] = -0.5;
  const loads: readonly (IAutoMovieVector3 | undefined)[] =
    prepareSoftBodyHeldLoads({
      columns: 2,
      rows: 1,
      restLength: new Float64Array(24).fill(-1),
      dt: 0.5,
      vertices: null,
    })({
      position: Float64Array.from([0, 0, 0, 2, 0, 0]),
      inverseMass: Float64Array.from([0, 1]),
      lambda,
      bendLambda: new Float64Array(0),
    });
  assert.deepEqual(loads, []);
});

test("reads the given bend vertices", () => {
  // The right-angle hinge x0 = 0, x1 = (1, 0, 0), x2 = (0, 1, 0), x3 = (0, 0,
  // 1) has gradient (0, 0, 1) on x2, so lambda 1 / 2 at scale 4 pulls (0, 0, 2).
  const loads: readonly (IAutoMovieVector3 | undefined)[] =
    prepareSoftBodyHeldLoads({
      columns: 2,
      rows: 2,
      restLength: new Float64Array(48).fill(-1),
      dt: 0.5,
      vertices: Int32Array.from([0, 1, 2, 3]),
    })({
      position: Float64Array.from([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1]),
      inverseMass: Float64Array.from([1, 1, 0, 1]),
      lambda: new Float64Array(48),
      bendLambda: Float64Array.from([0.5]),
    });
  assert.equal(loads.length, 3);
  assert.deepEqual(loads[2], { x: 0, y: 0, z: 2 });
});
