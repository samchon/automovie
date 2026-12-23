import type { IAutoMoviePerformanceReader, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TEST_BODIES } from "../test/bodies/TEST_BODIES";
import type { ITestBody } from "../test/bodies/ITestBody";
import { measureAttention } from "./measureAttention";

type Places = Readonly<Record<string, IAutoMovieVector3>>;

const INTERVAL = { start: 2, end: 6 };

/** The places of a body sheared forward, which is another posture. */
function lean(places: Places): Places {
  return Object.fromEntries(Object.entries(places).map(([name, { x, y, z }]) => [name, { x, y, z: z + 0.3 * y }]));
}

function enlarge(places: Places, by: number): Places {
  return Object.fromEntries(Object.entries(places).map(([name, { x, y, z }]) => [name, { x: by * x, y: by * y, z: by * z }]));
}

/** The length of the diagonal of the box that holds every joint. */
function sizeOf(places: Places): number {
  const spans: number[] = (["x", "y", "z"] as const).map((axis) => {
    const values: number[] = Object.values(places).map((place) => place[axis]);
    return Math.max(...values) - Math.min(...values);
  });
  return Math.hypot(...spans);
}

function performer(id: string, places: Places, dx: number = 0): IAutoMoviePerformanceReader.ISubject {
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  return {
    id, placement: null, root: { position: { x: dx, y: 0, z: 0 }, rotation },
    frames: Object.entries(places).map(([name, point]): IAutoMoviePerformanceReader.IFrame => ({
      type: "joint", performer: id, path: [name],
      world: { translation: { ...point, x: point.x + dx }, rotation, scale: { x: 1, y: 1, z: 1 } },
    })),
    bones: null, polygon: null, motion: null, clinical: null, velocity: null, angularVelocity: null,
    surfaces: [], bindings: [], travel: [], limbs: [], layers: [], coverage: null,
  };
}

type Input = Partial<Omit<Parameters<typeof measureAttention>[0], "performance">> & { readonly subjects: readonly string[] };

function observe(
  performers: (filmSecond: number) => IAutoMoviePerformanceReader.ISubject[],
  input: Input,
): ReturnType<typeof measureAttention> & { readonly reads: number } {
  let reads: number = 0;
  const result = measureAttention({
    interval: INTERVAL, ...input,
    performance: {
      interval: INTERVAL,
      read({ filmSecond }) {
        ++reads;
        return { success: true, value: {
          filmSecond, shapes: [], flights: [], inHand: [], effects: [], groupContacts: [], performers: performers(filmSecond),
        } };
      },
    },
  });
  return { ...result, reads };
}

function each(assertion: (body: ITestBody) => void): void {
  for (const body of TEST_BODIES) assertion(body);
}

test("reports every posture of any body that stays still, except a declared hold, from one sample per instant", (): void => {
  each(({ id, rest }): void => {
    const result = observe((filmSecond) => [
      performer("stiff", rest, 5),
      performer("leaning", lean(rest)),
      performer("brief", filmSecond < 3 ? rest : lean(rest)),
      performer("beat", rest),
      performer("walking", rest, filmSecond),
    ], { subjects: ["stiff", "leaning", "brief", "beat", "walking"], holds: [{ subject: "beat", ...INTERVAL }] });
    assert.ok(result.success);
    assert.equal(result.reads, 17);
    assert.deepEqual(result.value.map(({ subject, start, end, duration, limit }) => [subject, start, end, duration, limit]), [
      ["stiff", 2, 6, 4, 1.5], ["leaning", 2, 6, 4, 1.5], ["brief", 3, 6, 3, 1.5],
    ], id);
    const places: IAutoMovieVector3[] = Object.values(rest);
    const { point } = result.value[0]!;
    for (const axis of ["x", "y", "z"] as const) {
      const mean: number = places.reduce((sum, place) => sum + place[axis], 0) / places.length + (axis === "x" ? 5 : 0);
      assert.ok(Math.abs(point[axis] - mean) < 1e-12);
    }
  });
});

/**
 * A body ten times as large that also moves ten times as fast is as still as the
 * first, and the limit lies where the declared share of its size says.
 */
test("judges stillness by the body's own size, at the declared share", (): void => {
  each(({ id, rest }): void => {
    for (const by of [1, 10]) {
      const places: Places = enlarge(rest, by);
      const limit: number = 0.01 * sizeOf(places);
      const result = observe((filmSecond) => [
        performer("under", places, 0.99 * limit * filmSecond),
        performer("over", places, 1.01 * limit * filmSecond),
      ], { subjects: ["under", "over"], relativeSpeed: 0.01 });
      assert.ok(result.success);
      assert.deepEqual(result.value.map(({ subject }) => subject), ["under"], `${id} at ${by}`);
    }
  });
});

test("observes at the declared period, so a motion that repeats at a coarser one is seen", (): void => {
  each(({ id, rest }): void => {
    // Four full swings of 0.2 m each second come back at every quarter second.
    const swing = (filmSecond: number): IAutoMoviePerformanceReader.ISubject[] =>
      [performer("shaking", rest, 0.1 * Math.sin(8 * Math.PI * filmSecond))];
    const coarse = observe(swing, { subjects: ["shaking"] });
    assert.ok(coarse.success);
    assert.equal(coarse.value.length, 1, id);
    const fine = observe(swing, { subjects: ["shaking"], period: 1 / 24 });
    assert.ok(fine.success);
    assert.deepEqual(fine.value, [], id);
  });
});

test("reports from the declared shortest span on", (): void => {
  each(({ rest }): void => {
    const brief = (filmSecond: number): IAutoMoviePerformanceReader.ISubject[] =>
      [performer("brief", filmSecond < 5 ? enlarge(rest, 1 + filmSecond) : enlarge(rest, 6))];
    for (const [shortest, count] of [[1, 1], [1.25, 0]] as const) {
      const result = observe(brief, { subjects: ["brief"], shortest });
      assert.ok(result.success);
      assert.equal(result.value.length, count);
    }
  });
});

test("judges the interval to its very end, and refuses one that is too short to judge", (): void => {
  each(({ rest }): void => {
    // A quarter does not divide the interval, and the body moves in the rest.
    const late = (filmSecond: number): IAutoMoviePerformanceReader.ISubject[] =>
      [performer("late", rest, filmSecond > 4 ? 1 : 0)];
    const result = observe(late, { subjects: ["late"], interval: { start: 2, end: 4.1 } });
    assert.ok(result.success);
    assert.equal(result.reads, 10);
    assert.deepEqual(result.value.map(({ start, end }) => [start, end]), [[2, 4]]);

    const short = observe(late, { subjects: ["late"], interval: { start: 2, end: 3.4 } });
    assert.ok(!short.success);
    assert.equal(short.errors[0]!.path, "$input.interval");
    assert.equal(short.reads, 0);
    assert.ok(observe(late, { subjects: ["late"], interval: { start: 2, end: 3.4 }, shortest: 1 }).success);
  });
});

test("refuses a period, a span or a speed that is not above zero, at its own field", (): void => {
  for (const field of ["period", "shortest", "relativeSpeed"] as const)
    for (const value of [0, -1, NaN, Infinity]) {
      const result = observe(() => [], { subjects: ["actor"], [field]: value });
      assert.ok(!result.success);
      assert.equal(result.errors[0]!.path, `$input.${field}`);
    }
});

test("keeps both inclusive reporting thresholds around an intentional hold", (): void => {
  each(({ rest }): void => {
    const result = observe(() => [performer("actor", rest)], {
      subjects: ["actor"], holds: [{ subject: "actor", start: 3.5, end: 4.5 }],
    });
    assert.ok(result.success);
    assert.deepEqual(result.value.map(({ start, end }) => [start, end]), [[2, 3.5], [4.5, 6]]);
  });
});

test("locates both unavailable subjects and unprepared joints on the original film clock", (): void => {
  const result = observe(() => [performer("incomplete", {})], { subjects: ["missing", "incomplete"] });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error) => [error.path, error.location]), [
    ["$input.subjects[0]", { subject: "missing", filmTime: 2 }],
    ["$input.subjects[1]", { subject: "incomplete", filmTime: 2 }],
  ]);
});
