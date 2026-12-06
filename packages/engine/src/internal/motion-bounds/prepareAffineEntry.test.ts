import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { toMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import type { IAffineCenterPath } from "./IAffineCenterPath";
import { prepareAffineEntry } from "./prepareAffineEntry";
import { vector } from "./vector";

// A center at p moving at v; entry reads only its point at the window start.
function affine(p: IAutoMovieVector3, v: IAutoMovieVector3): IAffineCenterPath {
  return {
    type: "affine",
    interval: { start: 0, end: 100 },
    velocity: vector(v),
    at: (t: number) => vector({ x: p.x + v.x * t, y: p.y + v.y * t, z: p.z + v.z * t }),
  };
}

const STILL = affine({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 });
// Radius sum 2.
const REACH = toMotionKeyFraction(4);

function encloses(bracket: { start: number; end: number }, t: number): boolean {
  return bracket.start <= t && t <= bracket.end && bracket.end - bracket.start <= 1e-12;
}

describe("prepareAffineEntry", () => {
  test("brackets the first crossing of the radius-sum sphere", () => {
    // |10 − 2t| = 2 first at t = 4.
    const entry = prepareAffineEntry(STILL, affine({ x: 10, y: 0, z: 0 }, { x: -2, y: 0, z: 0 }), 0, 10, REACH)!;
    assert.equal(entry.contact, "crossing");
    assert.ok(encloses(entry.bracket, 4), JSON.stringify(entry.bracket));
    assert.equal(entry.compare(3.5), -1);
    assert.equal(entry.compare(4), 0);
    assert.equal(entry.compare(4.5), 1);
    // Past the closest approach at t = 5 the entry has already happened.
    assert.equal(entry.compare(7), 1);
  });

  test("reports a crossing at the window end as touch", () => {
    const entry = prepareAffineEntry(STILL, affine({ x: 10, y: 0, z: 0 }, { x: -2, y: 0, z: 0 }), 0, 4, REACH)!;
    assert.equal(entry.contact, "touch");
    assert.ok(encloses(entry.bracket, 4));
  });

  test("grazes a pass whose closest approach equals the radius sum", () => {
    // Offset 2 sideways, the pass is closest at t = 10.
    const pass = affine({ x: -10, y: 2, z: 0 }, { x: 1, y: 0, z: 0 });
    const tangent = prepareAffineEntry(STILL, pass, 0, 20, REACH)!;
    assert.equal(tangent.contact, "tangent");
    assert.ok(tangent.bracket.start <= 10 && 10 <= tangent.bracket.end);
    assert.equal(tangent.compare(10), 0);
    assert.equal(tangent.compare(9), -1);
    assert.equal(prepareAffineEntry(STILL, pass, 0, 10, REACH)!.contact, "touch");
    assert.equal(prepareAffineEntry(STILL, pass, 0, 9, REACH), undefined);
  });

  test("has no entry for an empty window, a relative rest, separation, overlap, a miss or a late entry", () => {
    const approach = affine({ x: 10, y: 0, z: 0 }, { x: -2, y: 0, z: 0 });
    assert.equal(prepareAffineEntry(STILL, approach, 5, 5, REACH), undefined);
    assert.equal(prepareAffineEntry(STILL, affine({ x: 10, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }), 0, 10, REACH), undefined);
    assert.equal(prepareAffineEntry(STILL, affine({ x: 10, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }), 0, 10, REACH), undefined);
    assert.equal(prepareAffineEntry(STILL, affine({ x: 1, y: 0, z: 0 }, { x: -2, y: 0, z: 0 }), 0, 10, REACH), undefined);
    assert.equal(prepareAffineEntry(STILL, affine({ x: -10, y: 3, z: 0 }, { x: 1, y: 0, z: 0 }), 0, 20, REACH), undefined);
    assert.equal(prepareAffineEntry(STILL, approach, 0, 3, REACH), undefined);
  });

  test("measures the relative motion of two moving centers", () => {
    // Both move +x at 1; b also closes on a at 2 along -x, so the result matches the still case.
    const a = affine({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 });
    const b = affine({ x: 10, y: 0, z: 0 }, { x: -1, y: 0, z: 0 });
    const entry = prepareAffineEntry(a, b, 0, 10, REACH)!;
    assert.equal(entry.contact, "crossing");
    assert.ok(encloses(entry.bracket, 4));
  });
});
