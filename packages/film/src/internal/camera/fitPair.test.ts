import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieFilmView, IAutoMovieResolvedCamera, IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { axialDepth } from "./axialDepth";
import { fitPair } from "./fitPair";
import { picturePoint } from "./picturePoint";
import { preparePair } from "./preparePair";
import { recordFilmWork } from "../test/recordFilmWork";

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
    const preparedGate: ReturnType<typeof preparePair> = preparePair(projection, { ...goal, theta });
    assert.ok(preparedGate);
    const camera: IAutoMovieResolvedCamera | null = fitPair({ projection, gate: preparedGate, points: [[first], [second]] });
    if (!camera) {
      assert.ok(v.length(v.subtract(first, second)) < 10);
      // Retain the original rays and relax only the depth clipping to prove why it refused.
      const relaxedProjection: IAutoMovieFilmView.IProjection = {
        ...projection, near: Number.MIN_VALUE, far: Infinity,
      };
      const relaxed = fitPair({ projection: relaxedProjection, gate: preparedGate, points: [[first], [second]] });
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
  // A known clipped case uses the same relaxed-depth proof.
  const clippedD: number = 0.1 * (1 - 1e-9);
  const clipped = fitPair({
    projection: lens, gate, points: [[{ x: 0, y: 0, z: -2 * clippedD }], [{ x: clippedD, y: 0, z: -clippedD }]],
  });
  assert.equal(clipped, null);
  const relaxed = fitPair({
    projection: { ...lens, near: Number.MIN_VALUE, far: Infinity },
    gate,
    points: [[{ x: 0, y: 0, z: -2 * clippedD }], [{ x: clippedD, y: 0, z: -clippedD }]],
  });
  assert.ok(relaxed);
  assert.ok(axialDepth(relaxed, { x: clippedD, y: 0, z: -clippedD }) < lens.near);
});

test("accepts exact and adjacent near and far bounds for both target orders", (): void => {
  const rayA: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };
  const rayB: IAutoMovieVector3 = { x: 0.6, y: 0, z: -0.8 };
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const forwardGate: NonNullable<ReturnType<typeof preparePair>> = {
    rays: [rayA, rayB], angle: Math.PI / 2, theta: 1, phi: 0, up,
    sideSign: 1, cosPhi: 1, sinPhi: 0, cosInner: 0, sinInner: 1, radiusRatio: 4 / 3,
  };
  const reverseGate: NonNullable<ReturnType<typeof preparePair>> = {
    rays: [rayB, rayA], angle: Math.PI / 2, theta: 1, phi: 0, up,
    sideSign: -1, cosPhi: 1, sinPhi: 0, cosInner: 0.6, sinInner: 0.8, radiusRatio: 5 / 3,
  };
  const A: IAutoMovieVector3 = { x: 0, y: 0, z: -10 };
  const B: IAutoMovieVector3 = { x: 7.5, y: 0, z: -10 };
  for (const [gate, first, second] of [
    [forwardGate, A, B],
    [reverseGate, B, A],
  ] as const) {
    for (const [near, far, accepted] of [
      [5, 10, true],
      [5, AutoMovieGeometryMath.adjacentFloat64(10, true), true],
      [5, AutoMovieGeometryMath.adjacentFloat64(10, false), false],
      [10, 20, true],
      [AutoMovieGeometryMath.adjacentFloat64(10, true), 20, false],
      [AutoMovieGeometryMath.adjacentFloat64(10, false), 20, true],
    ] as const) {
      const camera = fitPair({
        projection: { left: -1, right: 1, top: 1, bottom: -1, near, far },
        gate,
        points: [[first], [second]],
      });
      assert.equal(camera !== null, accepted, `${near}, ${far}`);
    }
  }
});

test("solves solvable near-coincident rays and keeps prepared and direct gates identical", (): void => {
  const closeLens: IAutoMovieFilmView.IProjection = {
    left: -1, right: 1, top: 1, bottom: -1, near: 0.1, far: 100,
  };
  const closeGoal: Goal = {
    points: [{ x: 0.5, y: 0.5 }, { x: 0.51, y: 0.5 }], theta: 0.01, phi: 0, up,
  };
  const gate = preparePair(closeLens, closeGoal);
  assert.ok(gate);
  const first: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const second: IAutoMovieVector3 = { x: 10, y: 0, z: 0 };
  const camera = fitPair({ projection: closeLens, gate, points: [[first], [second]] });
  assert.ok(camera);
  for (const [i, centre] of [first, second].entries()) {
    const seen = picturePoint({ camera, projection: closeLens }, centre);
    assert.ok(seen);
    near(seen.x, closeGoal.points[i]!.x, 1e-9);
    near(seen.y, closeGoal.points[i]!.y, 1e-9);
  }
  const direct = {
    rays: gate.rays, angle: gate.angle, theta: gate.theta, phi: gate.phi, up: gate.up,
  };
  const preparedWork = recordFilmWork();
  const directWork = recordFilmWork();
  const preparedCamera = fitPair({ projection: closeLens, gate, points: [[first], [second]] }, preparedWork.observer);
  const directCamera = fitPair({ projection: closeLens, gate: direct, points: [[first], [second]] }, directWork.observer);
  assert.deepEqual(directCamera, preparedCamera);
  assert.deepEqual(directWork.counts, preparedWork.counts);
  assert.equal(fitPair({
    projection: closeLens,
    gate: { ...gate, rays: [{ x: 0, y: 0, z: -1 }, { x: 0, y: 0, z: 1 }] },
    points: [[first], [second]],
  }), null);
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

test("checks the published pair pose against both original picture points and clip planes", () => {
  const lens = { left: -1, right: 1, bottom: -1, top: 1, near: 1, far: 2 };
  for (const reverse of [false, true]) {
    const requested: [IAutoMovieVector2, IAutoMovieVector2] =
      [{ x: reverse ? 1 : 0, y: 0.5 }, { x: reverse ? 0 : 1, y: 0.5 }];
    const gate = preparePair(lens, { points: requested, theta: Math.PI / 2, phi: 0, up });
    assert.ok(gate);
    Object.assign(requested[0], { y: 0.75 });
    requested[0] = { x: 0.25, y: 0.25 };
    assert.deepEqual(gate.picture?.points[0], { x: reverse ? 1 : 0, y: 0.5 });
    const targets = (z: number): Parameters<typeof fitPair>[0]["points"] =>
      [[{ x: reverse ? 3 : 0, y: 0, z }], [{ x: reverse ? 0 : 3, y: 0, z }]];
    const direct = { rays: gate.rays, theta: gate.theta, phi: 0, angle: gate.angle, up };
    for (const candidate of [gate, direct]) {
      const camera = fitPair({ projection: lens, gate: candidate, points: targets(0) });
      assert.ok(camera);
      for (const [i, region] of targets(0).entries()) {
        const local = AutoMovieGeometryQuaternion.rotateVector(
          AutoMovieGeometryQuaternion.inverse(camera.rotation), v.subtract(region[0]!, camera.position));
        near(-local.z, 1.5, 1e-9);
        near((1 - local.x / local.z) / 2, reverse ? 1 - i : i, 1e-9);
        near(local.y, 0, 1e-9);
      }
      // At 2^53 the desired 1.5 m offset rounds to 2. Even with a
      // relaxed far plane the resulting angle cannot reproduce both rays.
      for (const far of [2, 10])
        assert.equal(fitPair({ projection: { ...lens, far }, gate: candidate, points: targets(2 ** 53) }), null);
    }
  }
});
