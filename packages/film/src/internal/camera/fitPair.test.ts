import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieFilmView, IAutoMovieResolvedCamera, IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { axialDepth } from "./axialDepth";
import { fitPair } from "./fitPair";
import { picturePoint } from "./picturePoint";
import { preparePair } from "./preparePair";

const v: typeof AutoMovieGeometryVector3 = AutoMovieGeometryVector3;
const projection: IAutoMovieFilmView.IProjection = {
  left: -0.12, right: 0.08, top: 0.06, bottom: -0.05, near: 0.1, far: 1e5,
};
const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const points: [IAutoMovieVector2, IAutoMovieVector2] = [{ x: 0.3, y: 0.5 }, { x: 0.7, y: 0.5 }];

type Goal = Parameters<typeof preparePair>[1];

function angle(goal: Pick<Goal, "points">): number {
  const gate: ReturnType<typeof preparePair> = preparePair(projection, { ...goal, theta: 1e-3, phi: 0, up });
  assert.ok(gate);
  return gate.angle;
}

function solve(goal: Goal, first: IAutoMovieVector3, second: IAutoMovieVector3): IAutoMovieResolvedCamera | null {
  const gate: ReturnType<typeof preparePair> = preparePair(projection, goal);
  assert.ok(gate);
  return fitPair({ projection, gate, points: [[first], [second]] });
}

function near(actual: number, expected: number, tolerance: number): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected}`);
}

/** Mulberry32, a public-domain generator, for a repeatable sweep. */
function random(seed: number): () => number {
  let state: number = seed;
  return (): number => {
    state = (state + 0x6D2B79F5) | 0;
    let t: number = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

test("both centres project to the asked points over the whole legal range", (): void => {
  const next: () => number = random(1);
  function world(): IAutoMovieVector3 {
    return { x: 20 * next() - 10, y: 20 * next() - 10, z: 20 * next() - 10 };
  }
  let solved: number = 0;
  // Nearly every draw has a camera, so twice the count is far more than a working solver needs.
  for (let attempt: number = 0; solved < 1_000; ++attempt) {
    assert.ok(attempt < 2_000, `only ${solved} of ${attempt} goals have a camera`);
    const goal: Goal = {
      points: [{ x: next(), y: next() }, { x: next(), y: next() }], theta: 0, phi: 2 * Math.PI * next(), up,
    };
    // Closer picture points divide the rounding of the angle by a small sine.
    if (Math.hypot(goal.points[0].x - goal.points[1].x, goal.points[0].y - goal.points[1].y) < 0.05) continue;
    const theta: number = (0.05 + 0.9 * next()) * 2 * (Math.PI - angle(goal));
    const [first, second] = [world(), world()];
    const camera: IAutoMovieResolvedCamera | null = solve({ ...goal, theta }, first, second);
    if (!camera) {
      // Accept a refusal only when relaxing the clipping planes yields a camera
      // whose target depth lies outside the original near and far planes.
      const relaxedProjection: IAutoMovieFilmView.IProjection = {
        ...projection, near: Number.MIN_VALUE, far: Infinity,
      };
      const relaxedGate: ReturnType<typeof preparePair> = preparePair(relaxedProjection, { ...goal, theta });
      assert.ok(relaxedGate);
      const relaxed = fitPair({ projection: relaxedProjection, gate: relaxedGate, points: [[first], [second]] });
      assert.ok(relaxed, "no camera even without clipping");
      const clipped: boolean = [first, second].some((centre: IAutoMovieVector3): boolean => {
        const depth: number = axialDepth(relaxed, centre);
        return depth < projection.near || depth > projection.far;
      });
      assert.ok(clipped, "clipping must be the cause of a null camera");
      continue;
    }
    for (const [i, centre] of [first, second].entries()) {
      const seen: IAutoMovieVector2 | null = picturePoint({ camera, projection }, centre);
      assert.ok(seen);
      near(seen.x, goal.points[i]!.x, 1e-9);
      near(seen.y, goal.points[i]!.y, 1e-9);
    }
    ++solved;
  }
});

test("finds the camera of a hand-drawn triangle and refuses it only beyond a clipping plane", (): void => {
  // The axis meets this off-axis picture at (0.25, 0.25); (0.5, 0.25) is 45 degrees right of it.
  const lens: IAutoMovieFilmView.IProjection = {
    left: -0.1, right: 0.3, top: 0.1, bottom: -0.3, near: 0.1, far: 5,
  };
  // A camera at the origin that looks along -Z sees (0, 0, -2d) on its axis and (d, 0, -d) at 45
  // degrees. The triangle has its right angle at the second point, and theta is twice that angle.
  const gate: ReturnType<typeof preparePair> = preparePair(lens, {
    points: [{ x: 0.25, y: 0.25 }, { x: 0.5, y: 0.25 }], theta: Math.PI, phi: 0, up,
  });
  assert.ok(gate);
  near(gate.angle, Math.PI / 4, 1e-15);
  const place = (d: number): IAutoMovieResolvedCamera | null => fitPair({
    projection: lens, gate, points: [[{ x: 0, y: 0, z: -2 * d }], [{ x: d, y: 0, z: -d }]],
  });
  const camera: IAutoMovieResolvedCamera | null = place(1);
  assert.ok(camera);
  near(v.length(camera.position), 0, 1e-12);
  near(Math.abs(camera.rotation.w), 1, 1e-12);

  // The second point is the nearer one and meets the near plane, the first one the far plane.
  assert.ok(place(0.1 * (1 + 1e-9)));
  assert.equal(place(0.1 * (1 - 1e-9)), null);
  assert.ok(place(2.5 * (1 - 1e-9)));
  assert.equal(place(2.5 * (1 + 1e-9)), null);
});

test("the middle of the arc gives equal distances, a level camera and a level horizon", (): void => {
  const first: IAutoMovieVector3 = { x: -1, y: 1.5, z: 2 };
  const second: IAutoMovieVector3 = { x: 3, y: 1.5, z: -1 };
  const middle: number = Math.PI - angle({ points });
  const camera: IAutoMovieResolvedCamera | null = solve({ points, theta: middle, phi: 0, up }, first, second);
  assert.ok(camera);
  const distance: number = v.length(v.subtract(camera.position, first));
  near(v.length(v.subtract(camera.position, second)) / distance, 1, 1e-9);
  near(camera.position.y, 1.5, 1e-12);
  near(AutoMovieGeometryQuaternion.rotateVector(camera.rotation, { x: 1, y: 0, z: 0 }).y, 0, 1e-12);
  assert.ok(AutoMovieGeometryQuaternion.rotateVector(camera.rotation, up).y > 0);

  const raised: IAutoMovieResolvedCamera | null = solve({ points, theta: middle, phi: 0.4, up }, first, second);
  assert.ok(raised && raised.position.y > 1.5);
  const beside: IAutoMovieResolvedCamera | null = solve({ points, theta: 0.2, phi: 0, up }, first, second);
  assert.ok(beside);
  assert.ok(v.length(v.subtract(beside.position, first)) < v.length(v.subtract(beside.position, second)));
});

test("exchanging the regions with their points and mirroring theta keeps the camera", (): void => {
  const first: IAutoMovieVector3 = { x: 0, y: 12, z: 0 };
  const second: IAutoMovieVector3 = { x: 5, y: 1, z: 2 };
  const goal: Goal = { points: [{ x: 0.2, y: 0.3 }, { x: 0.8, y: 0.6 }], theta: 1.3, phi: 0.2, up };
  const a: IAutoMovieResolvedCamera | null = solve(goal, first, second);
  const b: IAutoMovieResolvedCamera | null = solve({
    ...goal, points: [goal.points[1], goal.points[0]], theta: 2 * (Math.PI - angle(goal)) - goal.theta,
  }, second, first);
  assert.ok(a && b);
  near(v.length(v.subtract(a.position, b.position)), 0, 1e-9);
  const { x, y, z, w } = a.rotation;
  near(Math.abs(x * b.rotation.x + y * b.rotation.y + z * b.rotation.z + w * b.rotation.w), 1, 1e-12);
});

test("accepts unit endpoints and refuses singular gates and overflowing arithmetic", (): void => {
  const endpoints: Goal = {
    points: [{ x: 0, y: 0 }, { x: 1, y: 1 }], theta: 1, phi: 0, up,
  };
  assert.ok(preparePair(projection, endpoints));
  for (const outside of [{ x: -Number.EPSILON, y: 0.5 }, { x: 1 + Number.EPSILON, y: 0.5 }])
    assert.equal(preparePair(projection, { ...endpoints, points: [outside, endpoints.points[1]] }), null);
  assert.equal(solve({ ...endpoints, up: { x: 0, y: 0, z: 0 } }, { x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }), null);
  const gate = preparePair(projection, { points, theta: 1, phi: 0, up });
  assert.ok(gate);
  assert.equal(fitPair({
    projection,
    gate: { ...gate, rays: [{ x: 0, y: 0, z: -1 }, { x: 0, y: 0, z: 1 }] },
    points: [[{ x: 0, y: 0, z: 0 }], [{ x: 2, y: 0, z: 0 }]],
  }), null);
  assert.equal(fitPair({
    projection,
    gate: { ...gate, rays: [{ x: 1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }] },
    points: [[{ x: 0, y: 0, z: 0 }], [{ x: 2, y: 0, z: 0 }]],
  }), null);
  assert.equal(solve({ points, theta: 1, phi: 0, up }, { x: Number.MAX_VALUE, y: 0, z: 0 }, { x: -Number.MAX_VALUE, y: 0, z: 0 }), null);
  assert.equal(solve({ points, theta: 1, phi: 0, up }, { x: 0, y: 0, z: 0 }, { x: 1e308, y: 0, z: 0 }), null);
});

test("checks exact and adjacent clipping bounds and refuses a point behind the camera", (): void => {
  const lens: IAutoMovieFilmView.IProjection = {
    left: -0.1, right: 0.3, top: 0.1, bottom: -0.3, near: 0.1, far: 5,
  };
  const gate = preparePair(lens, {
    points: [{ x: 0.25, y: 0.25 }, { x: 0.5, y: 0.25 }], theta: Math.PI, phi: 0, up,
  });
  assert.ok(gate);
  const place = (d: number): IAutoMovieResolvedCamera | null => fitPair({
    projection: lens, gate, points: [[{ x: 0, y: 0, z: -2 * d }], [{ x: d, y: 0, z: -d }]],
  });
  assert.ok(place(0.1));
  assert.ok(place(0.1 * (1 + 1e-9)));
  assert.equal(place(0.1 * (1 - 1e-9)), null);
  assert.ok(place(AutoMovieGeometryMath.adjacentFloat64(2.5, false)));
  assert.ok(place(2.5 * (1 - 1e-9)));
  assert.equal(place(AutoMovieGeometryMath.adjacentFloat64(2.5, true)), null);
  assert.equal(place(2.5 * (1 + 1e-9)), null);
  const camera = place(1);
  assert.ok(camera);
  assert.equal(picturePoint({ camera, projection: lens }, { x: 0, y: 0, z: 1 }), null);
});

test("reprojects both centres under each side's projection after a lens change", (): void => {
  const first: IAutoMovieVector3 = { x: 0, y: 0, z: -2 };
  const second: IAutoMovieVector3 = { x: 1, y: 0, z: -1 };
  const goal: Goal = { points: [{ x: 0.25, y: 0.25 }, { x: 0.5, y: 0.25 }], theta: 1, phi: 0, up };
  const lenses: readonly IAutoMovieFilmView.IProjection[] = [
    { left: -0.1, right: 0.3, top: 0.1, bottom: -0.3, near: 0.1, far: 5 },
    { left: -0.2, right: 0.4, top: 0.2, bottom: -0.4, near: 0.05, far: 8 },
  ];
  for (const projection of lenses) {
    const gate = preparePair(projection, goal);
    assert.ok(gate);
    const camera = fitPair({ projection, gate, points: [[first], [second]] });
    assert.ok(camera);
    for (const [i, centre] of [first, second].entries()) {
      const seen = picturePoint({ camera, projection }, centre);
      assert.ok(seen);
      near(seen.x, goal.points[i]!.x, 1e-9);
      near(seen.y, goal.points[i]!.y, 1e-9);
    }
  }
});

test("uses the angle between image rays for an orthogonal pair of near-plane vectors", (): void => {
  const lens: IAutoMovieFilmView.IProjection = {
    left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 100,
  };
  const goal: Goal = {
    points: [{ x: 0.75, y: 0.25 }, { x: 0.75, y: 1 }], theta: 1, phi: 0, up,
  };
  const gate = preparePair(lens, goal);
  assert.ok(gate);
  near(gate.angle, Math.PI / 2, 1e-15);
  const first: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const second: IAutoMovieVector3 = { x: 10, y: 0, z: 0 };
  const camera = fitPair({ projection: lens, gate, points: [[first], [second]] });
  assert.ok(camera);
  for (const [i, centre] of [first, second].entries()) {
    const seen = picturePoint({ camera, projection: lens }, centre);
    assert.ok(seen);
    near(seen.x, goal.points[i]!.x, 1e-9);
    near(seen.y, goal.points[i]!.y, 1e-9);
  }
});

test("refuses goals and regions that fix no camera", (): void => {
  const limit: number = 2 * (Math.PI - angle({ points }));
  for (const theta of [0, -1, limit, 7])
    assert.equal(preparePair(projection, { points, theta, phi: 0, up }), null);
  assert.equal(preparePair(projection, { points: [points[0], points[0]], theta: 1, phi: 0, up }), null);
  assert.equal(preparePair(projection, { points: [points[0], { x: 1.1, y: 0.5 }], theta: 1, phi: 0, up }), null);

  const goal: Goal = { points, theta: 1, phi: 0, up };
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  assert.equal(solve(goal, origin, origin), null);
  assert.equal(solve(goal, origin, { x: 0, y: 2, z: 0 }), null);
  assert.equal(solve(goal, origin, { x: 0.05, y: 0, z: 0 }), null);
  const gate: ReturnType<typeof preparePair> = preparePair(projection, goal);
  assert.ok(gate);
  assert.equal(fitPair({ projection, gate, points: [[origin], []] }), null);
});
