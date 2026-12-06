import type {
  IAutoMovieMeasurePhysicalMotionConstraint as MotionConstraint,
  IAutoMoviePhysicalSegmentState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareMeasurePhysicalMotionConstraint } from "./prepareMeasurePhysicalMotionConstraint";
import { preparePhysicalMotionAnchorPoint } from "./preparePhysicalMotionAnchorPoint";

describe("preparePhysicalMotionAnchorPoint", () => {
  it("reads the declared local, ray and blend modes including earlier untagged blends", () => {
    const states = { a: state(1), b: state(3) };
    const cases: [MotionConstraint.IAnchor, number][] = [
      [{ type: "local", bone: "a", localPoint: vector(0.5) }, 1.5],
      [{ type: "ray", bone: "a", ray: { from: "b", distance: 0.5 } }, 0.5],
      [{ type: "blend", bone: "a", blend: { other: "b", weight: 0.25 } }, 1.5],
      [{ bone: "a", blend: { other: "b", weight: 0.25 } }, 1.5],
    ];
    for (const [anchor, x] of cases)
      assert.deepEqual(preparePhysicalMotionAnchorPoint(anchor)(states), vector(x));
  });

  it("refuses missing, coincident and out-of-domain witnesses", () => {
    const states = { a: state(1), b: state(1) };
    const missing = preparePhysicalMotionAnchorPoint({ bone: "c" });
    const ray = preparePhysicalMotionAnchorPoint({ bone: "a", ray: { from: "b", distance: 1 } });
    const blend = preparePhysicalMotionAnchorPoint({ bone: "a", blend: { other: "b", weight: 1.1 } });
    assert.throws(() => missing(states), /Motion audit point missing: c/);
    assert.throws(() => ray(states), /Degenerate motion audit ray/);
    assert.throws(() => blend(states), /Invalid motion audit blended point/);
  });
});

describe("prepareMeasurePhysicalMotionConstraint", () => {
  it("uses the displayed point and the goal at the requested time", () => {
    const calls: number[] = [];
    const read = prepareMeasurePhysicalMotionConstraint({
      ...BASE,
      kind: "goal",
      point: { type: "local", bone: "a", localPoint: vector(0.5) },
      target: (time) => {
        calls.push(time);
        return vector(time);
      },
    });
    assert.equal(read({ a: state(3) }, 0.5), 3);
    assert.deepEqual(calls, [0.5]);
  });

  it("measures full and horizontal distances against independent triangle lengths", () => {
    const states = { a: state(0), b: state(3, 4) };
    const distance: MotionConstraint.IConstraint = {
      ...BASE,
      kind: "distance",
      from: { bone: "a" },
      to: { bone: "b" },
    };
    assert.equal(prepareMeasurePhysicalMotionConstraint(distance)(states, 0), 5);
    assert.equal(prepareMeasurePhysicalMotionConstraint({ ...distance, horizontal: true })(states, 0), 3);
  });

  it("uses zero for a straight bend and refuses a zero-length side", () => {
    const read = prepareMeasurePhysicalMotionConstraint({
      ...BASE,
      kind: "angle",
      from: { bone: "from" },
      pivot: { bone: "pivot" },
      to: { bone: "to" },
    });
    const base = { from: state(1), pivot: state(0) };
    assert.equal(read({ ...base, to: state(-1) }, 0), 0);
    assert.equal(read({ ...base, to: state(0, 1) }, 0), Math.PI / 2);
    assert.throws(() => read({ ...base, to: state(0) }, 0), /Degenerate motion audit angle/);
  });
});

const BASE: MotionConstraint.IConstraintBase = {
  label: "sample",
  start: 0,
  end: 1,
  maximum: 10,
};

function vector(x: number, y: number = 0): IAutoMovieVector3 {
  return { x, y, z: 0 };
}

function state(x: number, y: number = 0): IAutoMoviePhysicalSegmentState {
  return {
    position: vector(x, y),
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    velocity: vector(0),
    angularVelocity: vector(0),
  };
}
