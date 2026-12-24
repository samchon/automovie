import type {
  IAutoMovieFrameReference,
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
  IAutoMovieStagingCourse,
  IAutoMovieStagingCourseRate,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { evaluateStagedCurve } from "../internal/test/evaluateStagedCurve";
import { AutoMovieKinematicsPathLaying } from "./AutoMovieKinematicsPathLaying";

const still = { x: 0, y: 0, z: 0, w: 1 };
const end = (x: number, y: number, z: number, along: IAutoMovieVector3 | null = null): AutoMovieKinematicsPathLaying.IEnd =>
  ({ at: { position: { x, y, z }, rotation: still }, along, bend: null, rate: null });
const lay = (way: AutoMovieKinematicsPathLaying.IWay): IAutoMovieStagingResult<AutoMovieKinematicsPathLaying.ILaid> =>
  AutoMovieKinematicsPathLaying.lay({ way, tolerance: { distance: 1e-3, angle: 0.1, time: 1e-3 } });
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

describe("Ways of every kind", (): void => {
  type End = AutoMovieKinematicsPathLaying.IEnd;
  type Course = Exclude<IAutoMovieStagingCourse, IAutoMovieStagingCourseRate>;
  type Legs = Extract<Course, { readonly type: "route" }>["pieces"];
  type Point = Extract<Course, { readonly type: "points" }>["points"][number];
  const FREE = { type: "free" } as const;
  const TOLERANCE = 1e-3;

  /** Reproducible numbers from -1 to 1. */
  const draw = (seed: number): (() => number) => {
    let state = seed;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 2 ** 31 - 1;
    };
  };
  const near = (value: number | undefined, expected: number, within: number): void =>
    assert.ok(value !== undefined && Math.abs(value - expected) <= within, `${value} is not ${expected} within ${within}`);
  const list = <Value>(count: number, make: (index: number) => Value): readonly Value[] => Array.from({ length: count }, (_, index) => make(index));
  const through = (
    points: readonly Point[], seconds: readonly number[] | null = null, start: End = end(0, 0, 0), attitude: Course["attitude"] = FREE,
  ): AutoMovieKinematicsPathLaying.IWay => ({
    type: "course", start, seconds: seconds && Float64Array.from(seconds), surface: null, heights: null,
    course: { type: "points", frame: world, in: world, attitude, points },
  });
  const along = (pieces: Legs, start: End = end(0, 0, 0, { x: 0, y: 0, z: 1 }), attitude: Course["attitude"] = FREE): AutoMovieKinematicsPathLaying.IWay =>
    course({ type: "route", frame: world, in: world, attitude, pieces }, start);
  const onLine = (x: number, more: Partial<Point> = {}): Point => ({ place: { x, y: 0, z: 0 }, ...more });
  const kind = (way: AutoMovieKinematicsPathLaying.IWay): string | undefined => {
    const answer = lay(way);
    return answer.success ? undefined : answer.errors[0]?.kind;
  };
  /** Greatest jump of a derivative at the inner knots. */
  const jump = (curve: IAutoMovieStagedCurve, order: 1 | 2): number => {
    const read = (piece: number, axis: number, u: number): number => {
      const [, k1 = 0, k2 = 0, k3 = 0] = curve.coefficients.slice(4 * (curve.width * piece + axis), 4 * (curve.width * piece + axis) + 4);
      return order === 1 ? k1 + u * (2 * k2 + 3 * k3 * u) : 2 * k2 + 6 * k3 * u;
    };
    return Math.max(0, ...list(curve.times.length - 2, (piece) =>
      Math.max(...list(curve.width, (axis) => Math.abs(read(piece, axis, (curve.times[piece + 1] ?? 0) - (curve.times[piece] ?? 0)) - read(piece + 1, axis, 0))))));
  };

  test("evenly spaced points at even moments are passed without a halt", (): void => {
    const velocity = { x: 2, y: 0, z: 0 };
    const start: End = { ...end(0, 0, 0), rate: velocity };
    const { place: curve, even } = acceptStaged(lay(through([2, 4, 6, 8].map((x) => onLine(x, x === 8 ? { velocity } : {})), [1, 2, 3, 4], start)));
    assert.equal(even, true);
    for (let index = 0; index <= 40; index += 1) near(place(curve, index / 40, 1)[0], 8, 1e-9);
  });

  test("two moments at one place are a stand, and near places are passed without a way back", (): void => {
    const stood = acceptStaged(lay(through([200, 200, 300].map((x) => onLine(x)), [10, 20, 30]))).place;
    for (let index = 0; index <= 90; index += 1) {
      const [x = Number.NaN] = place(stood, index / 90);
      assert.ok(index < 30 ? x <= 200 + 1e-9 : index <= 60 ? Math.abs(x - 200) < 1e-9 : x >= 200 - 1e-9);
    }
    const crept = acceptStaged(lay(through([100, 101, 200].map((x) => onLine(x)), [10, 20, 30]))).place;
    for (let index = 0; index <= 300; index += 1) assert.ok((place(crept, index / 300, 1)[0] ?? -1) >= -1e-9);
  });

  test("a recorded course with velocities is the cubic between its keys, also where it creeps", (): void => {
    // 3 mm in each tenth of a second, below a tolerance of 5 mm.
    const velocity = { x: 0.03, y: 0, z: 0 };
    const points = list(11, (index) => onLine(0.003 * index, { velocity, at: { type: "instant", id: `key-${index}` } }));
    const seconds = list(11, (index) => index / 10);
    const crept = acceptStaged(AutoMovieKinematicsPathLaying.lay({ way: through(points, seconds), tolerance: { distance: 5e-3, angle: 0.5, time: 1e-3 } }));
    assert.equal(crept.place.times.length, 11);
    for (let index = 0; index <= 50; index += 1) near(place(crept.place, index / 50, 1)[0], 0.03, 1e-12);
    assert.deepEqual([...crept.passes], [...list(11, (index) => index / 10)]);
  });

  test("a course that only turns has its keyed attitude, with the stated turning speeds", (): void => {
    const about = (degrees: number): IAutoMovieQuaternion => ({ x: 0, y: Math.sin((degrees * Math.PI) / 360), z: 0, w: Math.cos((degrees * Math.PI) / 360) });
    const at = (index: number): NonNullable<Point["at"]> => ({ type: "instant", id: `key-${index}` });
    const keys = list(4, (index) => ({ at: at(index), rotation: about(40 * index), rate: { x: 0, y: 40, z: 0 } }));
    const laid = acceptStaged(lay(through(list(4, (index) => onLine(0, { at: at(index) })), [0, 1, 2, 3], end(0, 0, 0), { type: "keyed", keys })));
    assert.equal(laid.length, 0);
    assert.equal(laid.attitude?.times.length, 4);
    for (let index = 0; index <= 60; index += 1) {
      const [, y = 0, , w = 1] = evaluateStagedCurve(laid.attitude, index / 60);
      near((Math.atan2(y, w) * 360) / Math.PI, 2 * index, 0.05);
    }
    assert.ok(jump(laid.attitude ?? assert.fail(), 1) < 1e-9);
  });

  test("no other way through the points over the same parameter bends less", (): void => {
    const random = draw(17);
    for (let index = 0; index < 20; index += 1) {
      const points = list(6, () => ({ place: { x: random(), y: random(), z: random() } }));
      const laid = acceptStaged(lay(through(points)));
      const bending = (curve: IAutoMovieStagedCurve): number => list(400, (step) => place(curve, (step + 0.5) / 400, 2).reduce((sum, value) => sum + value * value, 0)).reduce((sum, value) => sum + value, 0) / 400;
      assert.ok(jump(laid.place, 2) < 1e-9 * Math.max(...laid.place.coefficients.map(Math.abs)));
      // The same course with one more point beside the way.
      const share = 0.5 * ((laid.passes[2] ?? 0) + (laid.passes[3] ?? 0));
      const aside = place(laid.place, share).map((value) => value + 0.02 * random());
      const knots = [0, ...laid.passes.slice(0, 3), share, ...laid.passes.slice(3)];
      const values = [[0, 0, 0], ...points.slice(0, 3).map(({ place: { x, y, z } }) => [x, y, z]), aside, ...points.slice(3).map(({ place: { x, y, z } }) => [x, y, z])];
      const other = acceptStaged(lay(through(values.slice(1).map(([x = 0, y = 0, z = 0]) => ({ place: { x, y, z } })))));
      if (knots.every((knot, k) => Math.abs(knot - ([0, ...other.passes][k] ?? 1)) < 1e-3)) assert.ok(bending(other.place) > bending(laid.place) * (1 - 1e-2));
    }
  });

  test("pieces to both sides have no jump of the bend, and their angles and lengths, at any size", (): void => {
    for (const size of [0.01, 1, 1000]) {
      const random = draw(4);
      for (let index = 0; index < 20; index += 1) {
        const pieces: Legs = list(5, (piece) => piece % 2 === 0
          ? { kind: "straight", length: size * (1 + Math.abs(random())), rise: 0.1 * size * random() }
          : { kind: "turn", radius: size * (2 + random()), angle: 90 * random() + 1 });
        const { place: curve, length, farthest, passes } = acceptStaged(AutoMovieKinematicsPathLaying.lay({
          way: along(pieces), tolerance: { distance: TOLERANCE * size, angle: 0.1, time: 1e-3 },
        }));
        const wanted = pieces.reduce((sum, piece) => sum + (piece.kind === "turn" ? (piece.radius * Math.abs(piece.angle) * Math.PI) / 180 : piece.kind === "straight" ? Math.hypot(piece.length, piece.rise ?? 0) : 0), 0);
        near(length, wanted, 1e-3 * wanted);
        assert.ok(farthest <= TOLERANCE * size);
        assert.equal(passes.length, 5);
        assert.ok(jump(curve, 2) <= 1e-7 * wanted);
        const [x = 0, , z = 0] = place(curve, 1, 1);
        const turned = pieces.reduce((sum, piece) => sum + (piece.kind === "turn" ? piece.angle : 0), 0);
        near(Math.abs(Math.sin((Math.atan2(x, z) - (turned * Math.PI) / 180) / 2)), 0, 1e-6);
      }
    }
  });

  test("a clothoid and its arc end where the integral of their bend says", (): void => {
    const { place: curve, farthest } = acceptStaged(lay(along([{ kind: "clothoid", length: 6, curvature: 0.2 }, { kind: "turn", radius: 5, angle: 40 }])));
    // The sum of many small steps with the heading at their middle.
    const heading = (s: number): number => (s < 6 ? (0.2 * s * s) / 12 : 0.6 + 0.2 * (s - 6));
    const whole = 6 + (5 * 40 * Math.PI) / 180;
    const steps = 20000;
    const [x, z] = [Math.sin, Math.cos].map((part) => list(steps, (index) => part(heading(((index + 0.5) * whole) / steps))).reduce((sum, value) => sum + value, 0) * (whole / steps));
    near(place(curve, 1)[0], x ?? 0, 1e-5);
    near(place(curve, 1)[2], z ?? 0, 1e-5);
    assert.ok(farthest < 1e-9);
  });

  test("the direction and the bend at the begin are taken over", (): void => {
    const bend = { x: 0.1, y: 0, z: 0 };
    const ahead = { x: 0, y: 0, z: 1 };
    for (const way of [
      through([{ place: { x: 1, y: 0, z: 4 } }, { place: { x: 4, y: 0, z: 6 } }], null, { ...end(0, 0, 0, ahead), bend }),
      along([{ kind: "turn", radius: 5, angle: 60 }], { ...end(0, 0, 0, ahead), bend }),
    ]) {
      const { place: curve } = acceptStaged(lay(way));
      const [speed, second] = [place(curve, 0, 1), place(curve, 0, 2)];
      const metres = Math.hypot(...speed);
      near((speed[2] ?? 0) / metres, 1, 1e-9);
      near((second[0] ?? 0) / metres ** 2, 0.1, 1e-6);
    }
  });

  test("a frame along the way points forward, also when it goes backward", (): void => {
    const attitude: Course["attitude"] = { type: "along", axis: { x: 1, y: 0, z: 0 }, upright: { x: 0, y: 1, z: 0 } };
    const facing = { ...end(0, 0, 0, { x: 0, y: 0, z: 1 }), at: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: -Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } } };
    const laid = acceptStaged(lay(along([{ kind: "turn", radius: 5, angle: 90 }, { kind: "straight", length: 3, reverse: true }], facing, attitude)));
    assert.equal(laid.corners.length, 1);
    const corner = laid.corners[0] ?? 0;
    for (let index = 1; index < 60; index += 1) {
      const at = index / 60;
      const [x = 0, y = 0, z = 0, w = 0] = evaluateStagedCurve(laid.attitude, at);
      const size = x * x + y * y + z * z + w * w;
      // The image of the axis +X.
      const pointed = [(w * w + x * x - y * y - z * z) / size, (2 * (x * y + w * z)) / size, (2 * (x * z - w * y)) / size];
      const speed = place(laid.place, at, 1);
      const cosine = speed.reduce((sum, value, axis) => sum + value * (pointed[axis] ?? 0), 0) / Math.hypot(...speed);
      if (Math.abs(at - corner) > 0.02) near(cosine, at < corner ? 1 : -1, 5e-6);
    }
  });

  test("a free end is straight up to its clearances for any two directions, and scales with its lengths", (): void => {
    const random = draw(23);
    for (let index = 0; index < 12; index += 1) {
      const unit = (): { readonly x: number; readonly y: number; readonly z: number } => {
        const [x, y, z] = [random(), 1.2 + random(), random()];
        const length = Math.hypot(x, y, z);
        return { x: x / length, y: y / length, z: z / length };
      };
      const [leaves, arrives] = [unit(), unit()];
      const make = (size: number): AutoMovieKinematicsPathLaying.ILaid => acceptStaged(lay({
        type: "free", from: end(0, 0, 0), to: end(0.7 * size, 0.1 * size, -0.2 * size), seconds: null,
        leaves: { direction: leaves, distance: 0.06 * size },
        arrives: { direction: { x: -arrives.x, y: -arrives.y, z: -arrives.z }, distance: 0.04 * size },
      }));
      const { place: curve } = make(1);
      const [, first = 0] = curve.times;
      const last = curve.times.at(-2) ?? 1;
      const across = (from: readonly number[], at: readonly number[], along: typeof leaves): number => {
        const way = at.map((value, axis) => value - (from[axis] ?? 0));
        const [a, b, c] = [along.x, along.y, along.z];
        const [x = 0, y = 0, z = 0] = way;
        return Math.hypot(y * c - z * b, z * a - x * c, x * b - y * a);
      };
      for (let step = 0; step <= 10; step += 1) {
        near(across([0, 0, 0], place(curve, (first * step) / 10), leaves), 0, 1e-9);
        near(across([0.7, 0.1, -0.2], place(curve, Math.min(1 - 1e-12, last + ((1 - last) * step) / 10)), arrives), 0, 1e-9);
      }
      assert.ok(jump(curve, 2) < 1e-6);
      const great = make(100).place;
      great.times.forEach((time, knot) => near(time, curve.times[knot] ?? -1, 1e-9));
      near(place(great, 0.4)[1], 100 * (place(curve, 0.4)[1] ?? 0), 1e-6);
    }
  });

  test("a level way of a free end rises by more than its clearance and by the same share at any length", (): void => {
    const up = { direction: { x: 0, y: 1, z: 0 }, distance: 0.05 };
    const rise = (length: number, distance: number): number => {
      const { place: curve } = acceptStaged(lay({
        type: "free", from: end(0, 0, 0), to: end(length, 0, 0), seconds: null, leaves: { ...up, distance }, arrives: { direction: { x: 0, y: -1, z: 0 }, distance },
      }));
      return Math.max(...list(401, (index) => place(curve, index / 400)[1] ?? 0)) / distance;
    };
    /**
     * The same rise from the integral of the squared second derivative, written out for a
     * level way whose second derivative is linear between the knots, with a clearance of 1.
     */
    const expected = (length: number): number => {
      const a = 0.17981; // First bend of the eased step with its peak in the middle.
      const across = 1 / (2 * (a / 4 - (a * a) / 3 + (0.5 - a) ** 2 / 3));
      let least = { cost: Number.POSITIVE_INFINITY, height: 0 };
      for (let t = 0.02; t < 0.48; t += 0.0005) {
        const w = 1 - 2 * t;
        const read = (speed: number): { readonly cost: number; readonly height: number } => {
          const b = (4 * speed * t - 6) / (t * t);
          const c = -(speed + (a * w * b) / 2) / (w * (0.5 - a / 2));
          return {
            cost: (across ** 2 * length ** 2) / (3 * w ** 3) + (2 * (12 - 12 * t * speed + 4 * (t * speed) ** 2)) / t ** 3
              + ((2 * a * w) / 3) * (b * b + b * c + c * c) + (1 - 2 * a) * w * c * c,
            height: 1 + (speed * w) / 2 + a * w * w * ((b * (0.5 - a / 3)) / 2 + (c * (0.5 - (2 * a) / 3)) / 2) + (c * w * w * (0.5 - a) ** 2) / 2,
          };
        };
        const [none, plus, minus] = [read(0).cost, read(1).cost, read(-1).cost];
        const settled = read((minus - plus) / (2 * (plus + minus - 2 * none)));
        if (settled.cost < least.cost) least = settled;
      }
      return least.height;
    };
    // The shares are searched to 0.003, and the rise changes by about 19 for each unit of a share.
    near(rise(7, 0.5), expected(14), 0.06);
    near(rise(0.7, 0.05), rise(7, 0.5), 1e-9);
  });

  test("a free end without a direction goes straight by the eased step", (): void => {
    const { place: curve, length } = acceptStaged(lay({ type: "free", from: end(0, 0, 0), to: end(3, 4, 0), seconds: 2, leaves: null, arrives: null }));
    near(length, 5, 1e-9);
    near(place(curve, 0.5)[0], 1.5, 1e-9);
    for (const at of [0, 1 - 1e-12]) for (const order of [1, 2] as const) near(Math.hypot(...place(curve, at, order)), 0, 1e-6);
  });

  test("what contradicts itself and what is not laid yet is refused by its kind", (): void => {
    const ahead = end(0, 0, 0, { x: 1, y: 0, z: 0 });
    assert.equal(kind(through([onLine(1), onLine(1)])), "conflict");
    assert.equal(kind(through([onLine(0)])), "conflict");
    assert.equal(kind(through([onLine(-1)], null, ahead)), "conflict");
    assert.equal(kind(through([onLine(1), onLine(2)], [2, 1])), "conflict");
    assert.equal(kind(through([onLine(1), onLine(2)], [0, 1])), "conflict");
    assert.equal(kind(through([onLine(1, { velocity: { x: 1, y: 0, z: 0 } })])), "missing");
    assert.equal(kind(through([onLine(1), onLine(2)], null, end(0, 0, 0), { type: "along", axis: { x: 0, y: 1, z: 0 }, upright: { x: 0, y: 1, z: 0 } })), "conflict");
    assert.equal(kind(through([{ place: { x: 0, y: 1, z: 0 } }], null, end(0, 0, 0), { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } })), "unsupported");
    assert.equal(kind({ type: "free", from: end(1, 1, 1), to: end(1, 1, 1), seconds: 1, leaves: null, arrives: null }), "conflict");
  });
});
