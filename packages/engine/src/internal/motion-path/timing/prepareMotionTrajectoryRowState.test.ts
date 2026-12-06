import type { IAutoMovieQuaternion } from "@automovie/interface";

import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IMotionTrajectoryPathRow } from "../geometry/IMotionTrajectoryPathRow";
import { prepareMotionTrajectoryRowState } from "./prepareMotionTrajectoryRowState";

// A row 10 m into the path whose pose runs along +X with fixed curvature terms.
function row(rise: number, run: number, span: number, reverse: boolean, heading: number): IMotionTrajectoryPathRow {
  return {
    rise,
    run,
    span,
    reverse,
    from: 10,
    progress: 4,
    advance: (along: number) => ({ x: along, y: 0, z: 0, heading, curvature: 0.1, rate: 0.2, second: 0.3 }),
  } as IMotionTrajectoryPathRow;
}

function quaternionClose(q: IAutoMovieQuaternion, e: IAutoMovieQuaternion): boolean {
  return nclose(q.x, e.x, 1e-14) && nclose(q.y, e.y, 1e-14) && nclose(q.z, e.z, 1e-14) && nclose(q.w, e.w, 1e-14);
}

const SAMPLE = { distance: 12, speed: 3, acceleration: 0.5, jerk: -1 };

describe("prepareMotionTrajectoryRowState", () => {
  test("places a flat row's sample at its distance along the row and yaws it to the heading", () => {
    const state = prepareMotionTrajectoryRowState(row(0, 5, 5, false, 90))(SAMPLE);
    assert.equal(state.distance, 12);
    assert.equal(state.speed, 3);
    assert.equal(state.acceleration, 0.5);
    assert.equal(state.jerk, -1);
    assert.equal(state.progress, 6);
    assert.equal(state.grade, 0);
    assert.equal(state.reverse, false);
    assert.deepEqual(state.placement.translation, { x: 2, y: 0, z: 0 });
    assert.deepEqual(state.placement.scale, { x: 1, y: 1, z: 1 });
    // A quarter turn about +Y.
    assert.ok(quaternionClose(state.placement.rotation, { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }));
    assert.equal(state.curvature, 0.1);
    assert.ok(nclose(state.curvatureRate, 0.2, 1e-15));
    assert.ok(nclose(state.curvatureSecond, 0.3, 1e-15));
  });

  test("tips a climbing row nose up by its grade and rescales curvature rates from run to span", () => {
    // A 3-4-5 grade: tan θ = 0.75, so the half-angle has cos² = 0.9 and sin² = 0.1.
    const state = prepareMotionTrajectoryRowState(row(3, 4, 5, false, 0))(SAMPLE);
    assert.equal(state.grade, 0.75);
    assert.ok(quaternionClose(state.placement.rotation, { x: -Math.sqrt(0.1), y: 0, z: 0, w: Math.sqrt(0.9) }));
    assert.ok(nclose(state.curvatureRate, (0.2 * 4) / 5, 1e-15));
    assert.ok(nclose(state.curvatureSecond, (0.3 * 16) / 25, 1e-15));
  });

  test("runs progress backwards and tips the other way on a reversed row", () => {
    const state = prepareMotionTrajectoryRowState(row(3, 4, 5, true, 0))(SAMPLE);
    assert.equal(state.progress, 2);
    assert.equal(state.reverse, true);
    assert.ok(quaternionClose(state.placement.rotation, { x: Math.sqrt(0.1), y: 0, z: 0, w: Math.sqrt(0.9) }));
  });

  test("holds a sample past the row at its end", () => {
    const state = prepareMotionTrajectoryRowState(row(0, 5, 5, false, 0))({ ...SAMPLE, distance: 40 });
    assert.equal(state.distance, 40);
    assert.deepEqual(state.placement.translation, { x: 5, y: 0, z: 0 });
    assert.equal(state.progress, 9);
  });
});
