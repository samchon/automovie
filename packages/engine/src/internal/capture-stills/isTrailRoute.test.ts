import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isTrailBaseline } from "./isTrailBaseline";
import { isTrailProjection } from "./isTrailProjection";
import { isTrailRoute } from "./isTrailRoute";
import { isTrailSupport } from "./isTrailSupport";

const P = { x: 0, y: 0, z: 0 };
const ROUTE = { id: "r", points: [P, P], requestedSpeed: 1, effectiveSpeed: 0.5 };

describe("isTrailRoute", (): void => {
  test("admits a named polyline of 2 to 1,201 points with positive speeds", (): void => {
    assert.equal(isTrailRoute(ROUTE), true);
    assert.equal(isTrailRoute({ ...ROUTE, points: Array(1_201).fill(P) }), true);
  });

  test("refuses each broken field", (): void => {
    for (const broken of [
      null,
      [ROUTE],
      { ...ROUTE, id: " " },
      { ...ROUTE, points: [P] },
      { ...ROUTE, points: Array(1_202).fill(P) },
      { ...ROUTE, points: [P, { x: 0, y: 0 }] },
      { ...ROUTE, requestedSpeed: 0 },
      { ...ROUTE, effectiveSpeed: "1" },
    ])
      assert.equal(isTrailRoute(broken), false, JSON.stringify(broken)?.slice(0, 60));
  });
});

describe("isTrailBaseline", (): void => {
  test("needs a time, a yaw, a position and a tangent", (): void => {
    const frame = { time: 0, yawDeg: 90, position: P, tangent: P };
    assert.equal(isTrailBaseline(frame), true);
    assert.equal(isTrailBaseline({ ...frame, yawDeg: null }), false);
    assert.equal(isTrailBaseline({ ...frame, tangent: [0, 0, 0] }), false);
  });
});

describe("isTrailProjection", (): void => {
  test("a projected status carries a device point; an unprojected one carries none", (): void => {
    for (const status of ["in-frame", "outside", "depth-clipped"]) {
      assert.equal(isTrailProjection({ status, ndc: P }), true);
      assert.equal(isTrailProjection({ status }), false);
    }
    for (const status of ["behind", "unprojectable"]) {
      assert.equal(isTrailProjection({ status }), true);
      assert.equal(isTrailProjection({ status, ndc: P }), false);
    }
    assert.equal(isTrailProjection({ status: "lost", ndc: P }), false);
    assert.equal(isTrailProjection(undefined), false);
  });
});

describe("isTrailSupport", (): void => {
  test("a failure, or a path with a local point, a gap and a nonnegative slip", (): void => {
    const held = { success: true, path: "floor", local: P, gap: -0.01, slip: 0 };
    assert.equal(isTrailSupport({ success: false }), true);
    assert.equal(isTrailSupport(held), true);
    assert.equal(isTrailSupport({ ...held, slip: -0.1 }), false);
    assert.equal(isTrailSupport({ ...held, path: 1 }), false);
    assert.equal(isTrailSupport({ success: "yes" }), false);
    assert.equal(isTrailSupport(null), false);
  });
});
