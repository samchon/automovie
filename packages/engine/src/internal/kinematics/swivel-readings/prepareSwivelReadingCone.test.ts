import type { IAutoMovieJointConstraint, IAutoMovieSwivelArcs } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { ISwivelJointRead } from "./ISwivelJointRead";
import { prepareSwivelReadingCone } from "./prepareSwivelReadingCone";

const CONE: IAutoMovieJointConstraint = { flexion: null, abduction: null, twist: null, swingDeg: 60 };
const SINE: IAutoMovieSwivelArcs.ISinusoid = { a: 0, b: 0, c: 1 };
const X: IAutoMovieSwivelArcs.ISinusoid = { a: 0.5, b: 1, c: 0 };
const Y: IAutoMovieSwivelArcs.ISinusoid = { a: 0, b: 0, c: 2 };
const MIDDLE: ISwivelJointRead = { type: "middle", sine: SINE };
const OUTER: ISwivelJointRead = { type: "outer", x: X, y: Y, turn: 1 };
const TWIST: ISwivelJointRead = { type: "middle", sine: { a: 0, b: 0, c: 0 } };

describe("prepareSwivelReadingCone", () => {
  test("pairs the middle reading's sine with the outer reading's x for either axis order", () => {
    const read = prepareSwivelReadingCone(CONE, undefined);
    const flexionOuter = read({ flexion: OUTER, abduction: MIDDLE, twist: TWIST })!;
    assert.equal(flexionOuter.middle, SINE);
    assert.equal(flexionOuter.outer, X);
    // 2 (1 + cos 60) = 3.
    assert.ok(Math.abs(flexionOuter.held - 3) <= 1e-12);
    const abductionOuter = read({ flexion: MIDDLE, abduction: OUTER, twist: TWIST })!;
    assert.equal(abductionOuter.middle, SINE);
    assert.equal(abductionOuter.outer, X);
  });

  test("has no cone for two readings of the same kind", () => {
    const read = prepareSwivelReadingCone(CONE, undefined);
    assert.equal(read({ flexion: MIDDLE, abduction: MIDDLE, twist: TWIST }), null);
    assert.equal(read({ flexion: OUTER, abduction: OUTER, twist: TWIST }), null);
  });

  test("has no cone without a swing limit or with an offset neutral", () => {
    const reading = { flexion: OUTER, abduction: MIDDLE, twist: TWIST };
    assert.equal(prepareSwivelReadingCone({ ...CONE, swingDeg: null }, undefined)(reading), null);
    assert.equal(prepareSwivelReadingCone(CONE, { flexion: { sign: 1, neutral: 10 } })(reading), null);
    assert.equal(prepareSwivelReadingCone(CONE, { abduction: { sign: 1, neutral: -5 } })(reading), null);
    assert.notEqual(prepareSwivelReadingCone(CONE, { flexion: { sign: -1, neutral: 0 } })(reading), null);
  });
});
