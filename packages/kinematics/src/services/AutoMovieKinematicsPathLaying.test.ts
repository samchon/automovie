import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieFrameReference,
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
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
const lay = (way: AutoMovieKinematicsPathLaying.IWay): IAutoMovieStagingResult<AutoMovieKinematicsPathLaying.ILaid, AutoMovieKinematicsPathLaying.ILaid | null> =>
  AutoMovieKinematicsPathLaying.lay({ way, tolerance: { distance: 1e-3, angle: 0.1, time: 1e-3 } });
const course = (value: AutoMovieKinematicsPathLaying.ICourse["course"], start = end(0, 0, 0, { x: 0, y: 0, z: 1 })): AutoMovieKinematicsPathLaying.ICourse =>
  ({ type: "course", course: value, start, seconds: null, keys: null, surface: null, solid: null, heights: null });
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
  test("a still keyed frame needs no bend or approximation even on a subnormal squared span", () => {
    const zero = { x: 0, y: 0, z: 0 };
    for (const count of [4, 32]) {
      let reads = 0;
      const seconds = Float64Array.from({ length: count }, (_, i) => i === count - 1 ? 1 : i * 1e-170);
      const result = lay({
        ...course({
          type: "points", frame: world, in: world,
          points: Array.from(seconds, () => ({ place: zero, velocity: zero })),
          attitude: {
            type: "keyed",
            keys: Array.from(seconds, (_, i) => ({
              at: { type: "instant" as const, id: `k${i}` },
              get rotation() { ++reads; return still; },
              rate: zero,
            })),
          },
        }, end(0, 0, 0)),
        seconds, keys: seconds,
      });
      const laid: AutoMovieKinematicsPathLaying.ILaid = acceptStaged(result);
      assert.ok(laid.attitude);
      assert.ok(reads >= count && reads <= 8 * count);
      for (const curve of [laid.place, laid.attitude]) {
        assert.deepEqual(curve.times, seconds);
        assert.ok(curve.coefficients.every((value, index) => value === (curve.width === 4 && index % 16 === 12 ? 1 : 0)));
      }
      assert.equal(result.warnings?.length ?? 0, 0);
    }
  });

  test("a short excursion smaller than a position step cannot certify the distance budget", () => {
    // At a quarter of the leg the exact displacement is 0.02 * 9 / 64 m.
    // The spacing at this origin is 1 / 128 m, so neither adjacent position suffices.
    const x = 35184372088832;
    const duration = 1e-110;
    const result = lay({
      ...course({
        type: "points", frame: world, in: world, attitude: { type: "free" },
        points: [0.02 / duration, 0, 0].map((speed) => ({
          place: { x, y: 0, z: 0 }, velocity: { x: speed, y: 0, z: 0 },
        })),
      }, end(x, 0, 0)),
      seconds: Float64Array.of(0, duration, 1),
    });
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.ok(result.errors.some(({ kind }) => kind === "undecided"));
  });
  test("a short Hermite leg keeps both clock edges and the following hold", () => {
    for (const seconds of [1e-110, 1e-112]) {
      const velocity = { x: 0, y: 0, z: 0 };
      const result: ReturnType<typeof lay> = lay({
        ...course({
          type: "points", frame: world, in: world, attitude: { type: "free" },
          points: [0, 1, 1].map((x) => ({ place: { x, y: 0, z: 0 }, velocity })),
        }, end(0, 0, 0)),
        seconds: Float64Array.of(0, seconds, 2),
      });
      const laid: AutoMovieKinematicsPathLaying.ILaid = acceptStaged(result);
      assert.deepEqual(result.warnings?.map(({ kind }) => kind), ["undecided"]);
      const curve = laid.place;
      assert.deepEqual([...laid.passes], [0, seconds / 2, 1]);
      assert.ok(curve.coefficients.every(Number.isFinite));
      assert.ok(Math.abs(laid.length - 1) < 1e-12);
      for (let i = 0; i <= 128; ++i) {
        const u = i / 128;
        const actual = evaluateStagedCurve(curve, u * seconds / 2)[0]!;
        assert.ok(Math.abs(actual - u * u * (3 - 2 * u)) <= 1e-3);
      }
      for (const t of [0, seconds / 2, 0.5, 1]) {
        assert.equal(evaluateStagedCurve(curve, t)[0], t === 0 ? 0 : 1);
        assert.equal(evaluateStagedCurve(curve, t, 1)[0], 0);
      }
    }
  });

  test("a clock too short even for finite acceleration gives a finding", () => {
    const velocity = { x: 0, y: 0, z: 0 };
    const result = lay({
      ...course({
        type: "points", frame: world, in: world, attitude: { type: "free" },
        points: [0, 1, 1].map((x) => ({ place: { x, y: 0, z: 0 }, velocity })),
      }, end(0, 0, 0)),
      seconds: Float64Array.of(0, 1e-220, 2),
    });
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.ok(result.errors.some(({ kind }) => kind === "undecided"));
  });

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

  test("without moments a velocity gives the way its direction, whatever its size", (): void => {
    const laid = [0.2, 1, 30].map((speed) => acceptStaged(lay(course({
      type: "points", frame: world, in: world, attitude: { type: "free" },
      points: [{ place: { x: 1, y: 0, z: 0 }, velocity: { x: 0, y: 0, z: speed } }, { place: { x: 1, y: 0, z: 2 } }],
    }, end(0, 0, 0)))));
    for (const { passes, place: curve } of laid) {
      const [x = 1, y = 1, z = 0] = place(curve, passes[0] ?? 0, 1);
      assert.ok(z > 0 && Math.abs(x) < 1e-9 * z && Math.abs(y) < 1e-9 * z);
      assert.ok(place(curve, 0.5).every((one, axis) => Math.abs(one - place(laid[0]!.place, 0.5)[axis]!) < 1e-12));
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
  type Course = AutoMovieKinematicsPathLaying.ICourse["course"];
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
  ): AutoMovieKinematicsPathLaying.ICourse => ({
    type: "course", start, seconds: seconds && Float64Array.from(seconds), keys: null, surface: null, solid: null, heights: null,
    course: { type: "points", frame: world, in: world, attitude, points },
  });
  const along = (pieces: Legs, start: End = end(0, 0, 0, { x: 0, y: 0, z: 1 }), attitude: Course["attitude"] = FREE): AutoMovieKinematicsPathLaying.ICourse =>
    course({ type: "route", frame: world, in: world, attitude, pieces }, start);
  const onLine = (x: number, more: Partial<Point> = {}): Point => ({ place: { x, y: 0, z: 0 }, ...more });
  const kind = (way: AutoMovieKinematicsPathLaying.IWay): string | undefined => {
    const answer = lay(way);
    return answer.success ? undefined : answer.errors[0]?.kind;
  };
  /** What was assumed for a way that meets everything. */
  const assumed = (way: AutoMovieKinematicsPathLaying.IWay): readonly string[] => {
    const answer = lay(way);
    return answer.success ? (answer.warnings ?? []).map((one) => one.kind) : assert.fail(answer.errors[0]?.reason);
  };
  /** The way that is laid beside what is wrong with it. */
  const drawn = (way: AutoMovieKinematicsPathLaying.IWay): AutoMovieKinematicsPathLaying.ILaid => lay(way).value ?? assert.fail("There is no way.");
  /** Whether no number of a way is without a value, and no place of it jumps. */
  const whole = ({ place: curve, attitude, metres }: AutoMovieKinematicsPathLaying.ILaid): void => {
    assert.ok([...curve.times, ...curve.coefficients, ...metres, ...(attitude?.coefficients ?? [])].every(Number.isFinite));
    for (let piece = 1; piece < curve.times.length - 1; piece += 1)
      for (let axis = 0; axis < 3; axis += 1) {
        const [k0 = 0, k1 = 0, k2 = 0, k3 = 0] = curve.coefficients.slice(4 * (3 * (piece - 1) + axis));
        const u = (curve.times[piece] ?? 0) - (curve.times[piece - 1] ?? 0);
        near(k0 + u * (k1 + u * (k2 + u * k3)), curve.coefficients[4 * (3 * piece + axis)]!, 1e-6);
      }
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

  test("a short turn keeps its direction and an unwritable route reports its size", () => {
    const laid = acceptStaged(lay(along([
      { kind: "straight", length: 1 },
      { kind: "turn", radius: 1e-10, angle: 90 },
      { kind: "straight", length: 1 },
    ])));
    near(place(laid.place, 1)[0], 1, TOLERANCE);
    near(place(laid.place, 1)[2], 1, TOLERANCE);
    assert.equal(kind(along([{ kind: "turn", radius: 1, angle: 360 * 4294967296 }])), "range");
    for (const rate of [{ x: 1, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }]) {
      const failed = lay({
        type: "free", from: { ...end(0, 0, 0), rate }, to: end(1, 1, 0), seconds: 1,
        leaves: { direction: { x: 0, y: 1, z: 0 }, distance: 0.1 }, arrives: null,
      });
      assert.ok(!failed.success && failed.value);
      assert.equal(failed.errors[0]!.kind, "conflict");
      assert.deepEqual(place(failed.value.place, 0, 1), [rate.x, rate.y, rate.z]);
    }
  });

  test("a reversal stops at its waypoint and explicit speed retains the whole distance", () => {
    const zero = { x: 0, y: 0, z: 0 };
    const stopped = acceptStaged(lay(through([onLine(1), onLine(-1, { velocity: zero })], [1, 2], { ...end(0, 0, 0), rate: zero })));
    near(place(stopped.place, 0.5, 1)[0], 0, 1e-12);
    near(stopped.length, 3, 1e-10);
    const back = acceptStaged(lay(through([onLine(9.8, { velocity: { ...zero, x: 19.8 } })], [1], { ...end(0, 0, 0), rate: { ...zero, x: -0.2 } })));
    near(place(back.place, 0.01)[0], -0.001, 1e-12);
    near(back.length, 9.802, 1e-10);
  });

  test("a near reversal has the same measured length whichever axis turns back", () => {
    const drift = 0.01;
    // Integral of sqrt(drift^2 + (2t - 1)^2), from zero to one.
    const length = (Math.sqrt(1 + drift * drift) + drift * drift * Math.asinh(1 / drift)) / 2;
    for (const scale of [1, 100]) {
      for (const swap of [false, true]) {
        const point = (x: number, z: number) => swap
          ? { x: z * scale, y: 0, z: x * scale }
          : { x: x * scale, y: 0, z: z * scale };
        const laid = acceptStaged(lay(through([{
          place: point(drift, 0), velocity: point(drift, 1),
        }], [1], { ...end(0, 0, 0), rate: point(drift, -1) })));
        near(laid.length, length * scale, 1e-3);
      }
    }
  });

  test("a symmetric change of heading keeps both flanks of the turn", () => {
    for (const side of [-1, 1]) {
      const attitude = { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } } as const;
      const laid = acceptStaged(lay(through([{
        place: { x: 0, y: 0, z: 0.1 }, velocity: { x: side, y: 0, z: 0.1 },
      }], [1], { ...end(0, 0, 0), rate: { x: -side, y: 0, z: 0.1 } }, attitude)));
      for (const at of [0.25, 0.5, 0.75]) {
        const [, y, , w] = evaluateStagedCurve(laid.attitude, at);
        near(2 * AutoMovieGeometryMath.atan2(y!, w!), AutoMovieGeometryMath.atan2(side * (2 * at - 1), 0.1), Math.PI / 1800);
      }
    }
  });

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
      const x: number = place(stood, index / 90)[0]!;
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

  test("a level way of a free end rises beyond its clearance while it goes on, by the same share at any size", (): void => {
    const up = { direction: { x: 0, y: 1, z: 0 }, distance: 0.05 };
    const rise = (length: number, distance: number): number => {
      const { place: curve } = acceptStaged(lay({
        type: "free", from: end(0, 0, 0), to: end(length, 0, 0), seconds: null, leaves: { ...up, distance }, arrives: { direction: { x: 0, y: -1, z: 0 }, distance },
      }));
      return Math.max(...list(401, (index) => place(curve, index / 400)[1] ?? 0)) / distance;
    };
    // The first clearance of 1/16 of the lines is passed after 0.21 of the time, at 0.8 of twice the
    // mean speed up to it. A cubic that leaves and comes back with that speed over the 0.58
    // between both rises by a quarter of its way more, 1.2 clearances.
    const share = rise(7, 0.5);
    near(share, 2.2, 0.3);
    near(rise(0.7, 0.05), share, 1e-6);
    // Up and down at one place has no way between, so it turns at the clearance.
    near(rise(0, 0.05), 1, 1e-6);
  });

  test("a free end without a direction goes straight by the eased step", (): void => {
    const { place: curve, length } = acceptStaged(lay({ type: "free", from: end(0, 0, 0), to: end(3, 4, 0), seconds: 2, leaves: null, arrives: null }));
    near(length, 5, 1e-9);
    near(place(curve, 0.5)[0], 1.5, 1e-9);
    for (const at of [0, 1 - 1e-12]) for (const order of [1, 2] as const) near(Math.hypot(...place(curve, at, order)), 0, 1e-6);
  });

  test("a round lets the way bend less and keeps every point within it, at any size", (): void => {
    const random = draw(31);
    for (const size of [1e-2, 1, 1e3])
      for (let index = 0; index < 8; index += 1) {
        const points = list(4 + (index % 5), () => ({ place: { x: size * random(), y: size * random(), z: size * random() } }));
        const round = size * (0.02 + 0.06 * (1 + random()));
        const make = (more: { readonly round?: number }): AutoMovieKinematicsPathLaying.ILaid =>
          acceptStaged(lay(course({ type: "points", frame: world, in: world, attitude: FREE, points, ...more }, end(0, 0, 0))));
        const [through3, rounded] = [make({}), make({ round })];
        const bending = (curve: IAutoMovieStagedCurve): number =>
          list(600, (step) => place(curve, (step + 0.5) / 600, 2).reduce((sum, value) => sum + value * value, 0)).reduce((sum, value) => sum + value, 0);
        assert.ok(bending(rounded.place) < bending(through3.place));
        let farthest = 0;
        points.forEach(({ place: { x, y, z } }, one) => {
          const [a = 0, b = 0, c = 0] = place(rounded.place, rounded.passes[one] ?? -1);
          farthest = Math.max(farthest, Math.hypot(a - x, b - y, c - z));
        });
        assert.ok(farthest <= round * (1 + 1e-9));
        near(rounded.farthest, farthest, 1e-9 * size);
        // No way of these is straight within its round, so the least bend uses a round up.
        near(rounded.farthest, round, 0.05 * round);
        // The last point is where the way ends, and the bend does not jump.
        const last = points.at(-1)?.place;
        near(Math.hypot(...place(rounded.place, 1).map((value, axis) => value - ([last?.x, last?.y, last?.z][axis] ?? 0))), 0, 1e-9 * size);
        assert.ok(jump(rounded.place, 2) < 1e-6 * Math.max(...rounded.place.coefficients.map(Math.abs)));
      }
    // A round that holds the straight line gives it.
    const straight = acceptStaged(lay(course({
      type: "points", frame: world, in: world, attitude: FREE, round: 1, points: [{ place: { x: 1, y: 0.2, z: 0 } }, { place: { x: 2, y: 0, z: 0 } }],
    }, end(0, 0, 0))));
    near(place(straight.place, 0.5)[1], 0, 1e-6);
  });

  test("the easement of Bloss turns by the angle of its formula and has no jump of its change", (): void => {
    const [length, curvature] = [6, 0.2];
    const { place: curve } = acceptStaged(lay(along([{ kind: "clothoid", length, curvature, easement: "bloss" }, { kind: "turn", radius: 5, angle: 30 }])));
    const heading = (s: number): number => {
      const t = Math.min(1, s / length);
      return curvature * length * (t ** 3 - t ** 4 / 2) + curvature * Math.max(0, s - length);
    };
    const whole = length + (5 * 30 * Math.PI) / 180;
    const steps = 20000;
    const [x, z] = [Math.sin, Math.cos].map((part) => list(steps, (index) => part(heading(((index + 0.5) * whole) / steps))).reduce((sum, value) => sum + value, 0) * (whole / steps));
    near(place(curve, 1)[0], x ?? 0, TOLERANCE);
    near(place(curve, 1)[2], z ?? 0, TOLERANCE);
    const [a = 0, , c = 0] = place(curve, 1, 1);
    near(Math.atan2(a, c), (curvature * length) / 2 + Math.PI / 6, 1e-6);
  });

  test("a timed course holds its final place while the attitude continues to turn", (): void => {
    const first = { type: "instant", id: "first" } as const;
    const final = { type: "instant", id: "final" } as const;
    const way: AutoMovieKinematicsPathLaying.ICourse = {
      ...through([onLine(1), onLine(3)], [1, 2], end(0, 0, 0), {
        type: "keyed",
        keys: [
          { at: first, rotation: still },
          { at: final, rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } },
        ],
      }),
      keys: Float64Array.of(0, 4), duration: 4,
    };
    const laid = acceptStaged(lay(way));
    near(laid.passes[0], 0.25, 1e-12);
    near(laid.passes[1], 0.5, 1e-12);
    near(evaluateStagedCurve(laid.place, 0.75)[0], 3, 1e-12);
    near(evaluateStagedCurve(laid.place, 0.75, 1)[0], 0, 1e-12);
    near(evaluateStagedCurve(laid.attitude, 1)[0], Math.SQRT1_2, 1e-12);
    assert.deepEqual(assumed(way), []);
  });

  test("keys of an attitude lie at their own seconds, also between the points", (): void => {
    const about = (degrees: number): IAutoMovieQuaternion => ({ x: 0, y: Math.sin((degrees * Math.PI) / 360), z: 0, w: Math.cos((degrees * Math.PI) / 360) });
    const at = (index: number): NonNullable<Point["at"]> => ({ type: "instant", id: `key-${index}` });
    const keys = [0, 30, 50].map((degrees, index) => ({ at: at(index), rotation: about(degrees) }));
    const laid = acceptStaged(lay({ ...through([onLine(1), onLine(3)], [1, 4], end(0, 0, 0), { type: "keyed", keys }), keys: Float64Array.of(0, 2.5, 4) }));
    for (const [second, degrees] of [[0, 0], [2.5, 30], [4, 50]] as const) {
      const [, y = 0, , w = 1] = evaluateStagedCurve(laid.attitude, second / 4);
      near((Math.atan2(y, w) * 360) / Math.PI, degrees, 1e-6);
    }
  });

  test("a point and a key whose moments never come are left out and told, and the way is that of the others", (): void => {
    const half = Math.SQRT1_2;
    const key = (id: string, rotation: IAutoMovieQuaternion) => ({ at: { type: "instant", id } as const, rotation });
    const [begin, lost, final] = [key("begin", still), key("lost", { x: half, y: 0, z: 0, w: half }), key("final", { x: 0, y: half, z: 0, w: half })];
    const others = acceptStaged(lay({
      ...through([onLine(1), onLine(3)], [1, 4], end(0, 0, 0), { type: "keyed", keys: [begin, final] }), keys: Float64Array.of(0, 4),
    }));
    const answer = lay({
      ...through([onLine(1), { place: { x: 2, y: 5, z: 0 } }, onLine(3)], [1, Infinity, 4], end(0, 0, 0), { type: "keyed", keys: [begin, lost, final] }),
      keys: Float64Array.of(0, Infinity, 4),
    });
    const { value } = answer;
    assert.ok(value && !answer.success);
    whole(value);
    assert.deepEqual([value.place, value.attitude], [others.place, others.attitude]);
    assert.ok(value.passes.every((at) => at >= 0 && at <= 1), `${value.passes}`);
    assert.deepEqual(answer.errors.map((one) => [one.kind, one.segments.join(".")]), [["missing", "course.points.1"], ["missing", "course.attitude.keys.1"]]);
  });

  test("a frame turns on the spot at a corner, the shorter way round, and rests at both ends", (): void => {
    const attitude: Course["attitude"] = { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } };
    for (const degrees of [30, 90, 150]) {
      const [sine, cosine] = [Math.sin((degrees * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180)];
      const laid: AutoMovieKinematicsPathLaying.ILaid = acceptStaged(lay(through(
        [{ place: { x: 0, y: 0, z: 2 }, corner: true }, { place: { x: 2 * sine, y: 0, z: 2 + 2 * cosine } }], null, end(0, 0, 0), attitude,
      )));
      const [from = 0, to = 0] = laid.corners;
      assert.equal(laid.corners.length, 2);
      near(to - from, degrees / 360 / (1 + degrees / 360), 1e-9);
      near(laid.passes[0], from, 1e-12);
      const angle = (at: number): number => {
        const [, y = 0, , w = 1] = evaluateStagedCurve(laid.attitude, at);
        return (Math.atan2(y, w) * 360) / Math.PI;
      };
      let before = -1e-6;
      for (let index = 0; index <= 20; index += 1) {
        const at = from + ((to - from) * index) / 20;
        near(Math.hypot(...place(laid.place, at).map((value, axis) => value - (axis === 2 ? 2 : 0))), 0, 1e-9);
        assert.ok(angle(at) >= before - 1e-6);
        before = angle(at);
      }
      near(angle(from), 0, 1e-6);
      near(angle((from + to) / 2), degrees / 2, 0.11);
      near(angle(to), degrees, 1e-6);
      for (const at of [from + 1e-9, to - 1e-9]) near(Math.hypot(...evaluateStagedCurve(laid.attitude, at, 1)), 0, 1e-4);
    }
  });

  test("a frame is carried through the vertical without a turn about its way", (): void => {
    const attitude: Course["attitude"] = { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } };
    // A lift: the upright axis stays that of the frame at the begin.
    const lifted = acceptStaged(lay(through([{ place: { x: 0, y: 3, z: 0 } }], null, end(0, 0, 0), attitude)));
    for (const at of [0, 0.5, 1]) {
      const [x = 0, y = 0, z = 0, w = 0] = evaluateStagedCurve(lifted.attitude, at);
      // A quarter turn about -X brings +Z to +Y.
      near(Math.abs(w - x) / Math.SQRT2, 1, 1e-6);
      near(Math.hypot(y, z), 0, 1e-6);
    }
    // A way that leans past the vertical in one plane has opposite upright axes on both sides of
    // it. The frame turns about its way there, and its forward axis stays on the way.
    const arch = acceptStaged(lay(through([[0, 1, 1], [0, 2, 1.02], [0, 3, 1]].map(([x = 0, y = 0, z = 0]) => ({ place: { x, y, z } })), null, end(0, 0, 0), attitude)));
    for (let index = 1; index < 100; index += 1) {
      const [x = 0, y = 0, z = 0, w = 0] = evaluateStagedCurve(arch.attitude, index / 100);
      const size = x * x + y * y + z * z + w * w;
      const forward = [(2 * (x * z + w * y)) / size, (2 * (y * z - w * x)) / size, (w * w + z * z - x * x - y * y) / size];
      const speed = place(arch.place, index / 100, 1);
      near(speed.reduce((sum, value, axis) => sum + value * (forward[axis] ?? 0), 0) / Math.hypot(...speed), 1, 1e-5);
    }
  });

  test("a way over a ground keeps its height over what its body does not bridge", (): void => {
    const [columns, rows, spacing] = [41, 41, 0.5];
    const height = (x: number, z: number): number => 0.3 * Math.sin(x) * Math.cos(0.7 * z);
    const samples = list(columns * rows, (index) => height((index % columns) * spacing - 10, Math.floor(index / columns) * spacing - 10));
    const ground: AutoMovieKinematicsPathLaying.IHeights["grounds"][number] = {
      kind: "ground", spaceId: "field", surfaceId: "ground", key: "field", holes: [],
      rule: { kind: "heightfield", originX: -10, originZ: -10, spacingX: spacing, spacingZ: spacing, columns, rows, samples: [...samples] },
      boundary: [{ x: -10, z: -10 }, { x: 10, z: -10 }, { x: 10, z: 10 }, { x: -10, z: 10 }],
    };
    const heights: AutoMovieKinematicsPathLaying.IHeights = { grounds: [ground], span: 1 };
    const bilinear = (x: number, z: number): number => {
      const [a, b] = [(x + 10) / spacing, (z + 10) / spacing];
      const [i, j] = [Math.floor(a), Math.floor(b)];
      const read = (u: number, v: number): number => samples[v * columns + u] ?? 0;
      const [s, t] = [a - i, b - j];
      return (1 - t) * ((1 - s) * read(i, j) + s * read(i + 1, j)) + t * ((1 - s) * read(i, j + 1) + s * read(i + 1, j + 1));
    };
    const above = 1.2;
    const start = end(-6, height(-6, -5) + above, -5, { x: 0, y: 0, z: 1 });
    const way = along([{ kind: "straight", length: 3 }, { kind: "turn", radius: 4, angle: 70 }, { kind: "straight", length: 2 }], start);
    const { place: curve } = acceptStaged(lay({ ...way, heights }));
    const [x0 = 0, y0 = 0, z0 = 0] = place(curve, 0);
    const held = y0 - bilinear(x0, z0);
    // The ground is met where it is read, every half length of the body.
    for (const at of curve.times.subarray(0, -1)) {
      const [x = 0, y = 0, z = 0] = place(curve, at);
      near(y - bilinear(x, z), held, 1e-9);
    }
    // Between two readings the ground bends by its second derivative alone: 0.3 (1 + 0.7^2) over
    // 0.5 m sags by an eighth of their product, 0.014 m, on either side of the way.
    for (let index = 0; index <= 700; index += 1) {
      const [x = 0, y = 0, z = 0] = place(curve, index / 700);
      near(y - bilinear(x, z), held, 0.03);
    }
    // A body as long as the way stands on both its ends and reads the ground once between them.
    const long = acceptStaged(lay({ ...way, heights: { grounds: [ground], span: 100 } })).place;
    assert.ok(long.times.length < curve.times.length);
    assert.ok(jump(curve, 2) < 1e-6 * Math.max(...curve.coefficients.map(Math.abs)));
    // Beyond the border the ground goes on by its own rule, and the way with it.
    const beyond = { ...along([{ kind: "straight", length: 30 }], start), heights };
    assert.equal(kind(beyond), "missed");
    whole(drawn(beyond));
    near(place(drawn(beyond).place, 1)[2], 25, TOLERANCE);
    // A second ground takes the way over at the border of the first one.
    const field: typeof ground = {
      ...ground, rule: { ...ground.rule, samples: samples.map(() => 2) } as typeof ground.rule,
      boundary: [{ x: -10, z: 10 }, { x: 10, z: 10 }, { x: 10, z: 40 }, { x: -10, z: 40 }],
    };
    const both = { ...beyond, heights: { grounds: [ground, field], span: 1 } };
    near(place(acceptStaged(lay(both)).place, 1)[1], 2 + held, 1e-9);
  });

  test("a route over a hanging deck goes down to where the deck hangs under its load", (): void => {
    const over = (lengths: readonly number[], mass: number | null): ReturnType<typeof lay> => lay({
      ...along([{ kind: "straight", length: 4 }], end(0, 1, -4, { x: 0, y: 0, z: 1 })),
      heights: {
        grounds: [], span: 1,
        decks: [{
          id: "bridge", width: 1, mass,
          cord: {
            from: { x: 0, y: 0, z: -4 }, to: { x: 0, y: 0, z: 4 }, lengths, density: 0.1, stretch: null, bend: 0,
            gravity: { x: 0, y: -9.8, z: 0 }, loads: [],
          },
        }],
      },
    });
    const read = (answer: ReturnType<typeof lay>): readonly [rise: number, kinds: readonly string[]] => {
      const { place: curve } = answer.value ?? assert.fail("There is no way.");
      return [place(curve, 1)[1]! - place(curve, 0)[1]!, answer.success ? [] : answer.errors.map(({ kind }) => kind)];
    };

    // Two pieces of 5 m between holds that are 8 m apart are two triangles of 3, 4 and 5 m under every load.
    for (const mass of [1, 100]) {
      const [rise, kinds] = read(over([5, 5], mass));
      near(rise, -3, 1e-3);
      assert.deepEqual(kinds, ["undecided"]);
    }
    // No pull holds a load on a straight cord that does not stretch, and an unknown one says nothing.
    for (const [lengths, mass, cause] of [[[4, 4], 100, "conflict"], [[5, 5], null, "missing"]] as const) {
      const [rise, kinds] = read(over(lengths, mass));
      near(rise, 0, 1e-12);
      assert.deepEqual(kinds, [cause, "uncalculated"]);
    }
  });

  test("the way over each surface is the shortest one and lies on it", (): void => {
    type Surface = NonNullable<AutoMovieKinematicsPathLaying.ICourse["surface"]>;
    type Solid = NonNullable<AutoMovieKinematicsPathLaying.ICourse["solid"]>;
    const over = (surface: Surface, solid: Solid | null, places: readonly (readonly [along: number, across: number])[], attitude: Course["attitude"] = FREE): AutoMovieKinematicsPathLaying.ICourse => ({
      type: "course", start: end(0, 0, 0), seconds: null, keys: null, heights: null, surface, solid,
      course: { type: "surface", frame: world, on: { type: "body", body: "thing" }, attitude, places: places.map(([one, across]) => ({ place: { along: one, across } })) },
    });
    const of: Surface = { type: "solid", solid: "shape" };
    const held = { id: "shape", material: "any" };
    const follow: Course["attitude"] = { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } };

    for (const side of [-1, 1]) {
      const start = { x: 0, y: 0, z: 0 };
      const line = { type: "line", closed: false, radius: 0, points: [start, start, { ...start, y: 2 * side }] } as const;
      const vertical = acceptStaged(lay(over(line, null, [[1, 0]], follow)));
      whole(vertical);
      near(place(vertical.place, 1)[1], side, 1e-9);
      for (const at of [0, 0.5, 1]) {
        const [x, y, z, w] = evaluateStagedCurve(vertical.attitude, at);
        near(2 * (y! * z! - x! * w!), side, 1e-6);
      }
      assert.equal(kind(over({ ...line, points: [start, start] }, null, [[1, 0]])), "conflict");
    }

    const patch: Surface = { type: "patch", outline: [{ x: -1, z: -1 }, { x: 1, z: -1 }, { x: 1, z: 1 }, { x: -1, z: 1 }] };
    const wiped = acceptStaged(lay(over(patch, null, [[0.5, 0], [0.5, 0.5], [0, 0.5], [0.5, 0.5]])));
    near(wiped.length, 2, 0.02);
    assert.ok(wiped.farthest <= TOLERANCE);
    // It turns back on its own line at the third place and rests there.
    assert.equal(wiped.corners.length, 1);
    near(wiped.corners[0], wiped.passes[2] ?? -1, 1e-12);

    // A cylinder of 0.3 m about X: a quarter around and 0.4 m along are one straight line on its side.
    const radius = 0.3;
    const roll: Solid = { ...held, kind: "cylinder", radius, halfLength: 2, transform: { position: { x: 0, y: -radius, z: 0 }, rotation: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 } } };
    const quarter = (radius * Math.PI) / 2;
    const helix = acceptStaged(lay(over(of, roll, [[0.4, quarter]], follow)));
    near(helix.length, Math.hypot(0.4, quarter), 2 * TOLERANCE);
    for (let index = 0; index <= 60; index += 1) {
      const [x = 0, y = 0, z = 0] = place(helix.place, index / 60);
      near(Math.hypot(y + radius, z), radius, TOLERANCE);
      near(radius * Math.atan2(z, y + radius), (quarter / 0.4) * x, 2 * TOLERANCE);
      // The upright axis points away from the axis of the cylinder.
      const [a = 0, b = 0, c = 0, d = 0] = evaluateStagedCurve(helix.attitude, index / 60);
      const size = a * a + b * b + c * c + d * d;
      const up = [(2 * (a * b - d * c)) / size, (d * d + b * b - a * a - c * c) / size, (2 * (b * c + d * a)) / size];
      near(((up[1] ?? 0) * (y + radius) + (up[2] ?? 0) * z) / Math.hypot(y + radius, z), 1, 1e-4);
    }

    // A ball: the shortest way is the arc of the great circle.
    const ball: Solid = { ...held, kind: "sphere", radius: 0.5, transform: { position: { x: 0, y: -0.5, z: 0 }, rotation: still } };
    const arc = acceptStaged(lay(over(of, ball, [[0.5, 0.6]])));
    const [x1 = 0, y1 = 0, z1 = 0] = place(arc.place, 1);
    near(arc.length, 0.5 * Math.acos((0.5 * (y1 + 0.5)) / 0.25), 2 * TOLERANCE);
    for (let index = 0; index <= 60; index += 1) {
      const [x = 0, y = 0, z = 0] = place(arc.place, index / 60);
      near(Math.hypot(x, y + 0.5, z), 0.5, TOLERANCE);
      near((x * z1 - z * x1) / Math.hypot(x1, z1), 0, TOLERANCE);
    }
    near(Math.hypot(x1, y1 + 0.5, z1), 0.5, TOLERANCE);

    // Along a line with a bend: a site on it takes the corner, and one 0.1 m above it goes around.
    const bent = (y: number): Surface => ({ type: "line", closed: false, radius: 0, points: [[-1, y, 0], [1, y, 0], [1, y - 1, 0]].map(([x = 0, b = 0, z = 0]) => ({ x, y: b, z })) });
    near(acceptStaged(lay(over(bent(0), null, [[1.5, 0]]))).length, 1.5, 0.01);
    near(acceptStaged(lay(over(bent(-0.1), null, [[1.5, 0]]))).length, 1.5 + (0.1 * Math.PI) / 2, 0.01);
    near(acceptStaged(lay(over(bent(0.1), null, [[1.5, 0]]))).length, 1.3, 0.01);

    // Without coordinates of its own a surface is the plane of its site.
    for (const [way, told] of [[over({ type: "point" }, null, [[1, 0.5]], follow), "conflict"], [over(of, null, [[1, 0.5]], follow), "missing"]] as const) {
      assert.equal(kind(way), told);
      whole(drawn(way));
      place(drawn(way).place, 1).forEach((value, axis) => near(value, [1, 0, 0.5][axis]!, 1e-9));
    }
    const notched: Surface = { type: "patch", outline: [[-1, -1], [1, -1], [1, 1], [0.6, 1], [0.6, -0.5], [0.4, -0.5], [0.4, 1], [-1, 1]].map(([x = 0, z = 0]) => ({ x, z })) };
    assert.equal(kind(over(notched, null, [[0.8, 0]])), "missed");
    assert.equal(kind(over(patch, null, [[1.2, 0]])), "missed");
    assert.equal(kind(over(of, roll, [[2.1, 0]])), "missed");
    place(drawn(over(patch, null, [[1.2, 0]])).place, 1).forEach((value, axis) => near(value, [1.2, 0, 0][axis]!, 1e-9));

    // A frame above the surface begins where it is and has come down at the first place.
    const above = { ...over(patch, null, [[0.5, 0], [0.5, 0.5]], follow), start: end(0, 0.2, 0) };
    assert.equal(kind(above), "missed");
    const landed = drawn(above);
    whole(landed);
    near(place(landed.place, 0)[1], 0.2, 1e-12);
    for (const at of [landed.passes[0] ?? -1, 0.8, 1]) near(place(landed.place, at)[1], 0, 1e-9);
    near(place(landed.place, 0, 1)[1], 0, 1e-9);

    // Opposite places on a ball: half of a great circle, whichever one is taken.
    const halfway = acceptStaged(lay(over(of, ball, [[0.5 * Math.PI, 0]])));
    near(halfway.length, 0.5 * Math.PI, 2 * TOLERANCE);
    for (let index = 0; index <= 60; index += 1) {
      const [x = 0, y = 0, z = 0] = place(halfway.place, index / 60);
      near(Math.hypot(x, y + 0.5, z), 0.5, TOLERANCE);
    }
    assert.ok(assumed(over(of, ball, [[0.5 * Math.PI, 0]])).includes("missing"));

    // A site 0.1 m inside of a line with parts shorter than that has no distance that it could keep.
    const zigzag: Surface = { type: "line", closed: false, radius: 0, points: [[-1, 0.5, 0], [1, 0.5, 0], [1, 0.4, 0], [3, 0.4, 0]].map(([x = 0, y = 0, z = 0]) => ({ x, y, z })) };
    assert.equal(kind(over(zigzag, null, [[2, 0]])), "conflict");
    whole(drawn(over(zigzag, null, [[2, 0]])));
  });

  test("what contradicts itself is told, and the nearest way is laid beside it", (): void => {
    const forward: Course["attitude"] = { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } };
    const ahead = end(0, 0, 0, { x: 1, y: 0, z: 0 });
    const met = (way: AutoMovieKinematicsPathLaying.IWay, at: number, wanted: readonly number[]): void => {
      whole(drawn(way));
      place(drawn(way).place, at).forEach((value, axis) => near(value, wanted[axis]!, 1e-9));
    };
    // Nothing is missed where the way passes one place once, or never leaves the begin.
    assert.deepEqual(assumed(through([onLine(1), onLine(1)])), ["missing"]);
    assert.deepEqual(drawn(through([onLine(1), onLine(1), onLine(2)])).passes, Float64Array.of(0.5, 0.5, 1));
    assert.deepEqual(assumed(through([onLine(0)])), ["missing"]);
    assert.equal(drawn(through([onLine(0)], null, end(0, 0, 0), forward)).length, 0);
    met(through([onLine(0)]), 0.5, [0, 0, 0]);
    const still: AutoMovieKinematicsPathLaying.IWay = { type: "free", from: end(1, 1, 1), to: end(1, 1, 1), seconds: 1, leaves: null, arrives: null };
    assert.deepEqual(assumed(still), ["missing"]);
    met(still, 0.7, [1, 1, 1]);

    // A first point behind the begin is reached by a turn to the left, which is -Z for a way along +X.
    const back = through([onLine(-1)], null, ahead);
    assert.deepEqual(assumed(back), ["missing"]);
    met(back, 1, [-1, 0, 0]);
    assert.ok((place(drawn(back).place, 0, 1)[0] ?? 0) > 0 && (place(drawn(back).place, 0.4)[2] ?? 0) < -0.1);

    // Points are passed in the order of their moments, and each at its own.
    const swapped = through([onLine(1), onLine(2)], [2, 1]);
    assert.deepEqual(assumed(swapped), ["conflict"]);
    met(swapped, 0.5, [2, 0, 0]);
    met(swapped, 1, [1, 0, 0]);
    assert.deepEqual(drawn(swapped).passes, Float64Array.of(1, 0.5));
    const twice = through([onLine(1), onLine(5), onLine(2)], [1, 1, 2]);
    assert.equal(kind(twice), "conflict");
    met(twice, 0.5, [1, 0, 0]);
    near(drawn(twice).farthest, 4, 1e-9);
    // A point stated again at its second and place is one point. It contradicts only by what it adds.
    const velocity = { x: 1, y: 0, z: 0 };
    const again = (first: Partial<Point>, second: Partial<Point>): AutoMovieKinematicsPathLaying.IWay =>
      through([onLine(1, first), onLine(1, second), onLine(2)], [1, 1, 2]);
    for (const [first, second] of [[{}, {}], [{ velocity }, {}], [{ velocity }, { velocity }], [{ corner: true }, { corner: true }]] as const) {
      const alone = acceptStaged(lay(through([onLine(1, first), onLine(2)], [1, 2])));
      assert.deepEqual(assumed(again(first, second)), []);
      assert.deepEqual(drawn(again(first, second)).place, alone.place);
      assert.deepEqual(drawn(again(first, second)).passes, Float64Array.of(0.5, 0.5, 1));
      near(drawn(again(first, second)).farthest, 0, 1e-9);
    }
    for (const [first, second] of [[{}, { velocity }], [{ velocity }, { velocity: { x: 2, y: 0, z: 0 } }], [{}, { corner: true }]] as const)
      assert.equal(kind(again(first, second)), "conflict");
    // A frame that is elsewhere at the begin goes to the next point.
    const late = through([onLine(1), onLine(2)], [0, 1]);
    assert.equal(kind(late), "missed");
    met(late, 0, [0, 0, 0]);
    met(late, 1, [2, 0, 0]);
    assert.equal(kind(through([onLine(1, { corner: true, velocity: { x: 1, y: 0, z: 0 } }), onLine(2)], [1, 2])), "conflict");

    const upright = through([onLine(1), onLine(2)], null, end(0, 0, 0), { type: "along", axis: { x: 0, y: 1, z: 0 }, upright: { x: 0, y: 1, z: 0 } });
    assert.equal(kind(upright), "conflict");
    whole(drawn(upright));

    // The moments of the points leave no time for the turn at a corner. The place keeps its
    // seconds, and the frame turns within a quarter of each leg beside the corner.
    const sharp = through([onLine(1, { corner: true }), { place: { x: 1, y: 0, z: 1 } }], [1, 2], end(0, 0, 0), forward);
    assert.equal(kind(sharp), "conflict");
    met(sharp, 0.5, [1, 0, 0]);
    const facing = (at: number): number => {
      const [, y = 0, , w = 0] = evaluateStagedCurve(drawn(sharp).attitude, at);
      return (2 * Math.atan2(y, w) * 180) / Math.PI;
    };
    near(Math.abs(facing(0.374) - facing(0)), 0, 0.2);
    near(Math.abs(facing(0.5) - facing(0)), 45, 0.5);
    near(Math.abs(facing(0.626) - facing(0)), 90, 0.2);

    const flat = lay(through([onLine(1), onLine(2)]));
    const none = AutoMovieKinematicsPathLaying.lay({ way: through([onLine(1), onLine(2)]), tolerance: { distance: 0, angle: 0, time: 1e-3 } });
    assert.ok(!none.success && none.errors.every((one) => one.kind === "range") && none.errors.length === 2);
    assert.deepEqual(none.value?.place, flat.value?.place);
  });

  test("a piece without a length is left out, and a frame that points up sets off to where it would come down", (): void => {
    const straight = { kind: "straight", length: 2 } as const;
    const short = along([straight, { kind: "turn", radius: 0, angle: 90 }, straight]);
    assert.equal(kind(short), "range");
    whole(drawn(short));
    near(drawn(short).length, 4, TOLERANCE);
    assert.deepEqual([...drawn(short).passes].map((one) => Math.round(1e6 * one) / 1e6), [0.5, 0.5, 1]);
    assert.equal(drawn(along([{ kind: "straight", length: 0 }])).length, 0);
    // Raised from +Z by a quarter of a turn about X, so its upright axis points to -Z.
    const raised: End = { ...end(0, 0, 0), at: { position: { x: 0, y: 0, z: 0 }, rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } } };
    assert.deepEqual(assumed(along([straight], raised)), ["missing"]);
    place(drawn(along([straight], raised)).place, 1).forEach((value, axis) => near(value, [0, 0, 2][axis]!, 1e-9));
  });

  test("keys without a place on the way lie evenly between the others, and half a turn goes to the left", (): void => {
    const turned = (degrees: number): IAutoMovieQuaternion => ({ x: 0, y: Math.sin((degrees * Math.PI) / 360), z: 0, w: Math.cos((degrees * Math.PI) / 360) });
    const keyed = (angles: readonly number[]): Course["attitude"] => ({
      type: "keyed", keys: angles.map((one, index) => ({ at: { type: "instant", id: `key-${index}` }, rotation: turned(one) })),
    });
    const heading = (way: AutoMovieKinematicsPathLaying.IWay, at: number): number => {
      const [, y = 0, , w = 0] = evaluateStagedCurve(drawn(way).attitude, at);
      return (2 * Math.atan2(y, w) * 180) / Math.PI;
    };
    const spread = through([onLine(1), onLine(2)], null, end(0, 0, 0), keyed([30, 60]));
    assert.deepEqual(assumed(spread), ["missing"]);
    near(heading(spread, 0.5), 30, 1e-6);
    near(heading(spread, 1), 60, 1e-6);
    const half = through([onLine(1), onLine(2)], null, end(0, 0, 0), keyed([180]));
    assert.deepEqual(assumed(half), ["missing", "missing"]);
    near(heading(half, 0.5), 90, 1e-6);
  });

  test("admitLink merges sorted certain/possible and blocked/undecided windows with exact inclusive boundaries (#8813)", (): void => {
    // Exact closure bracket [1.9, 2.1] over [0, 3]: open at 1.8 s, undecided at 2.0 s, refused at 2.2 s.
    const base = {
      domain: { start: 0, end: 3 },
      blocked: [{ start: 2.1, end: 3 }],
      undecided: [{ start: 1.9, end: 2.1 }],
    };
    const openRes = AutoMovieKinematicsPathLaying.admitLink({ ...base, crossingSeconds: 1.8 });
    assert.equal(openRes.verdict, "open");
    assert.equal(openRes.admitted, true);
    assert.equal(openRes.earliest, 0);
    assert.ok(Math.abs(openRes.longestCertain - 1.9) < 1e-12);
    assert.ok(Math.abs(openRes.longestPossible - 2.1) < 1e-12);

    const undecidedRes = AutoMovieKinematicsPathLaying.admitLink({ ...base, crossingSeconds: 2.0 });
    assert.equal(undecidedRes.verdict, "undecided");
    assert.equal(undecidedRes.admitted, false);
    assert.deepEqual(undecidedRes.bracket, [1.9, 2.1]);

    const refusedRes = AutoMovieKinematicsPathLaying.admitLink({ ...base, crossingSeconds: 2.2 });
    assert.equal(refusedRes.verdict, "refused");
    assert.equal(refusedRes.admitted, false);

    // Exact inclusive boundary: 1.9 s admitted, 1.9 + 2^-40 s undecided.
    const exact = AutoMovieKinematicsPathLaying.admitLink({ ...base, crossingSeconds: 1.9 });
    assert.equal(exact.verdict, "open");
    const justOver = AutoMovieKinematicsPathLaying.admitLink({ ...base, crossingSeconds: 1.9 + 2 ** -40 });
    assert.equal(justOver.verdict, "undecided");

    // Merging disjoint open + possibleOpen + blocked + undecided scales linearly from N=16 to 2N=32.
    const buildIntervals = (count: number) => ({
      domain: { start: 0, end: 4 * count },
      crossingSeconds: 1,
      open: Array.from({ length: count }, (_, i) => ({ start: 4 * i, end: 4 * i + 2 })),
      possibleOpen: Array.from({ length: count }, (_, i) => ({ start: 4 * i + 2, end: 4 * i + 2.5 })),
      blocked: Array.from({ length: count }, (_, i) => ({ start: 4 * i + 3, end: 4 * i + 3.5 })),
      undecided: Array.from({ length: count }, (_, i) => ({ start: 4 * i + 1.5, end: 4 * i + 1.8 })),
    });
    const r16 = AutoMovieKinematicsPathLaying.admitLink(buildIntervals(16));
    const r32 = AutoMovieKinematicsPathLaying.admitLink(buildIntervals(32));
    assert.equal(r16.verdict, "open");
    assert.equal(r32.verdict, "open");
    assert.equal(r16.windows.length, 16);
    assert.equal(r32.windows.length, 32);
    assert.equal(r32.possibleWindows.length, 32);
  });

  test("admitLink ends spans without a bound with the domain, selects possibleOpen brackets and scales linearly from N=16 to 2N=32", (): void => {
    // Blocked from the first second to the end of time, only the first second is left.
    const blocked = AutoMovieKinematicsPathLaying.admitLink({
      domain: { start: 0, end: 5 },
      crossingSeconds: 2,
      blocked: [{ start: 1, end: Infinity }],
    });
    assert.equal(blocked.verdict, "refused");
    assert.equal(blocked.admitted, false);
    assert.equal(blocked.windows.length, 0);
    assert.equal(blocked.longestPossible, 1);

    // The same span is only in doubt here, so the crossing stays possible and is not admitted.
    const undecided = AutoMovieKinematicsPathLaying.admitLink({
      domain: { start: 0, end: 5 },
      crossingSeconds: 2,
      undecided: [{ start: 1, end: Infinity }],
    });
    assert.equal(undecided.verdict, "undecided");
    assert.equal(undecided.admitted, false);
    assert.deepEqual(undecided.certainSpans, [{ start: 0, end: 1 }]);
    assert.deepEqual(undecided.bracket, [1, 5]);

    // possibleOpen beyond open produces an undecided bracket on the uncertain extension.
    const extended = AutoMovieKinematicsPathLaying.admitLink({
      domain: { start: 0, end: 5 },
      crossingSeconds: 2.5,
      open: [{ start: 0, end: 2 }],
      possibleOpen: [{ start: 2, end: 3 }],
    });
    assert.equal(extended.verdict, "undecided");
    assert.equal(extended.admitted, false);
    assert.deepEqual(extended.bracket, [2, 3]);

    // Work-count guard: span reads grow linearly (<= 2.2x) from N=16 to 2N=32 intervals.
    const measureReads = (count: number): number => {
      let reads: number = 0;
      const track = (spans: readonly { readonly start: number; readonly end: number }[]) =>
        spans.map((span) => ({
          get start() {
            ++reads;
            return span.start;
          },
          get end() {
            ++reads;
            return span.end;
          },
        }));
      const res = AutoMovieKinematicsPathLaying.admitLink({
        domain: { start: 0, end: 4 * count },
        crossingSeconds: 1,
        open: track(Array.from({ length: count }, (_, i) => ({ start: 4 * i, end: 4 * i + 2 }))),
        blocked: track(Array.from({ length: count }, (_, i) => ({ start: 4 * i + 3, end: 4 * i + 3.5 }))),
        undecided: track(Array.from({ length: count }, (_, i) => ({ start: 4 * i + 1.5, end: 4 * i + 1.8 }))),
      });
      assert.equal(res.verdict, "open");
      assert.equal(res.windows.length, count);
      return reads;
    };
    const reads16 = measureReads(16);
    const reads32 = measureReads(32);
    assert.ok(reads16 > 0 && reads32 <= 2.2 * reads16, `reads16=${reads16}, reads32=${reads32}`);
  });

  test("lay skips height and attitude passes on plain free courses, handles timed multi-corner turnInPassing, and preserves edit/restore parity", (): void => {
    const basePoints = [
      { place: { x: 1, y: 0, z: 0 } },
      { place: { x: 2, y: 0.5, z: 0 } },
      { place: { x: 3, y: 0.5, z: 1 } },
      { place: { x: 4, y: 0, z: 1 } },
    ];
    const startEnd = {
      at: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      along: null,
      bend: null,
      rate: null,
    };
    const makePlain = (points: typeof basePoints): AutoMovieKinematicsPathLaying.IProps => ({
      tolerance: { distance: 1e-3, angle: 0.5, time: 1e-3 },
      way: {
        type: "course",
        course: { type: "points", frame: { type: "world" }, in: { type: "world" }, points, attitude: { type: "free" } },
        seconds: null,
        keys: null,
        surface: null,
        solid: null,
        heights: null,
        start: startEnd,
      },
    });
    const plain = acceptStaged(AutoMovieKinematicsPathLaying.lay(makePlain(basePoints)));
    assert.equal(plain.attitude, null);
    assert.equal(plain.corners.length, 0);
    // Edit one interior point, verify change, then restore and assert bit-for-bit parity.
    const editedPoints = basePoints.map((p, i) => (i === 1 ? { place: { x: 2, y: 1.5, z: 0 } } : p));
    const edited = acceptStaged(AutoMovieKinematicsPathLaying.lay(makePlain(editedPoints)));
    assert.notDeepEqual(edited.place, plain.place);
    const restored = acceptStaged(AutoMovieKinematicsPathLaying.lay(makePlain(basePoints)));
    assert.deepEqual(restored, plain);

    // Timed multi-corner course exercises turnInPassing with Set-based corner lookup.
    const cornered = AutoMovieKinematicsPathLaying.lay({
      tolerance: { distance: 1e-3, angle: 0.5, time: 1e-3 },
      way: {
        type: "course",
        course: {
          type: "points",
          frame: { type: "world" },
          in: { type: "world" },
          points: [
            { place: { x: 0, y: 0, z: 2 }, corner: true },
            { place: { x: 2, y: 0, z: 2 }, corner: true },
            { place: { x: 2, y: 0, z: 4 } },
          ],
          attitude: { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } },
        },
        seconds: Float64Array.of(1, 2, 3),
        duration: 3,
        keys: null,
        surface: null,
        solid: null,
        heights: null,
        start: startEnd,
      },
    });
    assert.ok(cornered.value !== null && cornered.value.attitude !== null);
  });
});
