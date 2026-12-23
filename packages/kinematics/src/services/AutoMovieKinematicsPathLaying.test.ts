import type {
  IAutoMovieFrameReference,
  IAutoMovieStagedCurve,
  IAutoMovieStagingCourse,
  IAutoMovieStagingCourseRate,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { AutoMovieKinematicsPathLaying } from "./AutoMovieKinematicsPathLaying";

const still = { x: 0, y: 0, z: 0, w: 1 };
const end = (x: number, y: number, z: number, along: IAutoMovieVector3 | null = null): AutoMovieKinematicsPathLaying.IEnd =>
  ({ at: { position: { x, y, z }, rotation: still }, along, bend: null, rate: null });
const lay = (way: AutoMovieKinematicsPathLaying.IWay): IAutoMovieStagingResult<AutoMovieKinematicsPathLaying.ILaid> =>
  AutoMovieKinematicsPathLaying.lay({ way, around: [], tolerance: { distance: 1e-3, angle: 0.1, time: 1e-3 } });
const course = (value: Exclude<IAutoMovieStagingCourse, IAutoMovieStagingCourseRate>, start = end(0, 0, 0, { x: 0, y: 0, z: 1 })): AutoMovieKinematicsPathLaying.IWay =>
  ({ type: "course", course: value, start, seconds: null, surface: null, heights: null });
const place = (curve: IAutoMovieStagedCurve, at: number, order: 0 | 1 | 2 = 0): readonly number[] => {
  const piece: number = Math.max(0, curve.times.subarray(0, -1).filter((time) => time <= at).length - 1);
  const u: number = at - (curve.times[piece] ?? 0);
  return [0, 1, 2].map((axis) => {
    const [k0 = 0, k1 = 0, k2 = 0, k3 = 0] = curve.coefficients.subarray(4 * (3 * piece + axis), 4 * (3 * piece + axis) + 4);
    return order === 0 ? k0 + k1 * u + k2 * u * u + k3 * u ** 3 : order === 1 ? k1 + 2 * k2 * u + 3 * k3 * u * u : 2 * k2 + 6 * k3 * u;
  });
};
const world: IAutoMovieFrameReference = { type: "world" };

describe("The shape of a way", (): void => {
  test("straight and circular pieces have the length of their formulas", (): void => {
    const { length, place: curve } = acceptStaged(lay(course({
      type: "route", frame: world, in: world, attitude: { type: "free" }, pieces: [{ kind: "straight", length: 4 }],
    })));
    assert.ok(Math.abs(length - 4) < 1e-6);
    assert.ok(Math.abs((place(curve, 1)[2] ?? 0) - 4) < 1e-6);
    const turn = acceptStaged(lay(course({
      type: "route", frame: world, in: world, attitude: { type: "free" }, pieces: [{ kind: "turn", radius: 5, angle: 90 }],
    })));
    assert.ok(Math.abs(turn.length - (5 * Math.PI) / 2) < 2e-3);
  });

  test("points are passed and the bend has no jump, at any size", (): void => {
    for (const size of [0.01, 1, 1000]) {
      const points = [[1, 0, 1], [2, 0.5, 1], [3, 0, 3]].map(([x = 0, y = 0, z = 0]) => ({ place: { x: x * size, y: y * size, z: z * size } }));
      const { place: curve, passes } = acceptStaged(lay(course({ type: "points", frame: world, in: world, attitude: { type: "free" }, points }, end(0, 0, 0))));
      points.forEach((point, index) => {
        const [x = 0, y = 0, z = 0] = place(curve, passes[index] ?? -1);
        assert.ok(Math.hypot(x - point.place.x, y - point.place.y, z - point.place.z) < 1e-6 * size);
      });
      curve.times.slice(1, -1).forEach((time) => {
        const [before, after] = [place(curve, time - 1e-12, 2), place(curve, time, 2)];
        before.forEach((value, axis) => assert.ok(Math.abs(value - (after[axis] ?? 0)) < 1e-3 * size * 100));
      });
    }
  });

  test("a declared corner is named and not rounded", (): void => {
    const { corners, farthest } = acceptStaged(lay(course({
      type: "points", frame: world, in: world, attitude: { type: "free" },
      points: [{ place: { x: 1, y: 0, z: 0 }, corner: true }, { place: { x: 1, y: 0, z: 1 } }],
    }, end(0, 0, 0))));
    assert.equal(corners.length, 1);
    assert.ok(farthest < 1e-9);
  });

  test("a free end leaves and arrives along its straight pieces", (): void => {
    const up = { direction: { x: 0, y: 1, z: 0 }, distance: 0.05 };
    const { place: curve } = acceptStaged(lay({
      type: "free", from: end(0, 0, 0), to: end(0.7, 0.2, 0), seconds: null, leaves: up, arrives: { ...up, direction: { x: 0, y: -1, z: 0 } },
    }));
    const [x = 1, y = 0] = place(curve, 1e-3);
    assert.ok(Math.abs(x) < 1e-3 * Math.max(y, 1e-6) + 1e-9);
    assert.ok(Math.max(...Array.from({ length: 101 }, (_, index) => place(curve, index / 100)[1] ?? 0)) >= 0.25 - 1e-6);
  });
});
