import type { IAutoMovieRigLoose, IAutoMovieRigMass, IAutoMovieStagedMotion, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying, AutoMovieKinematicsStagedSampling } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieFilmOperations } from "../../operations/AutoMovieFilmOperations";
import { existsFrom } from "../test/staged/existsFrom";
import { postMotion } from "../test/staged/postMotion";
import { measureStagedAttention } from "./measureStagedAttention";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** Diagonal of the box around the knob of 0.2 m and the origin of the arm in its middle. */
const SIZE: number = 0.4 * Math.sqrt(3);

/** A post that moves along x with a speed, with or without its masses. */
function post(speed: number, known: boolean = true): IAutoMovieStagedMotion {
  const motion: IAutoMovieStagedMotion = postMotion(ORIGIN, { x: speed, y: 0, z: 0 });
  const mass: IAutoMovieRigMass | null = known ? { mass: 2, centre: ORIGIN, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: ORIGIN } : null;
  return { ...motion, bodies: motion.bodies.map((body) => ({ ...body, rig: { ...body.rig,
    rig: { ...body.rig.rig, links: body.rig.rig.links.map((link) => ({ ...link, mass })) } } })) };
}

function observe(motion: IAutoMovieStagedMotion, fields: Partial<Parameters<typeof measureStagedAttention>[0]> = {}): ReturnType<typeof measureStagedAttention> {
  return measureStagedAttention({ motion, subjects: ["post"], interval: { start: 0, end: 4 }, ...fields });
}

test("a body is still up to the declared share of its own size", (): void => {
  for (const [share, count] of [[0.99, 1], [1.01, 0]] as const) {
    const found: ReturnType<typeof observe> = observe(post(share * 0.05 * SIZE), { relativeSpeed: 0.05 });
    assert.ok(found.success);
    assert.deepEqual(found.value.map(({ subject, start, end, duration, limit }) => [subject, start, end, duration, limit]),
      count ? [["post", 0, 4, 4, 1.5]] : []);
  }
});

test("the public attention clock prepares rates only for moving free spans", (): void => {
  const original = AutoMovieKinematicsMotionPlaying.prepare;
  const queries: AutoMovieKinematicsMotionPlaying.IRead[] = [];
  const prepare = vi.spyOn(AutoMovieKinematicsMotionPlaying, "prepare").mockImplementation((props) => {
    const result = original(props);
    if (!result.success) return result;
    return { ...result, value: {
      ...result.value,
      read: (request) => {
        queries.push(request);
        return result.value.read(request);
      },
    } };
  });
  const speed = vi.spyOn(AutoMovieKinematicsStagedSampling, "bodySpeed");
  try {
    const costs: number[][] = [];
    const chosen: number[][] = [];
    for (const count of [8, 16]) {
      for (const kind of ["still", "held", "moving"] as const) {
        const base = post(kind === "still" ? 0 : 1);
        const body = base.bodies[0]!;
        const subjects = Array.from({ length: count }, (_, i) => `post${i}`);
        let linkReads: number = 0;
        const links = body.rig.rig.links.map((link) => ({
          ...link,
          get id(): string { ++linkReads; return link.id; },
        }));
        const rig = { ...body.rig, rig: { ...body.rig.rig, links } };
        const motion = {
          ...base,
          bodies: subjects.map((id) => ({ ...body, id, rig })),
          orders: [{ interval: base.interval, bodies: Int32Array.from(subjects.keys()) }],
        };
        queries.length = 0;
        prepare.mockClear();
        speed.mockClear();
        const film = AutoMovieFilmOperations.stateless();
        const result = film.attention({
          motion, subjects, interval: base.interval,
          holds: kind === "still" ? [] : subjects.slice(kind === "moving" ? 1 : 0)
            .map((subject) => ({ subject, ...base.interval })),
        });
        assert.ok(result.success);
        assert.deepEqual(result.value.map(({ subject, start, end }) => [subject, start, end]),
          kind === "still" ? subjects.map((id) => [id, 0, 4]) : []);
        if (kind === "moving") {
          assert.equal(prepare.mock.calls.length, 1);
          chosen.push(Array.from(prepare.mock.calls[0]![0].bodies ?? []));
          // Four seconds, at most one measurement per 24 Hz boundary including both ends.
          assert.ok(speed.mock.calls.length > 0 && speed.mock.calls.length <= 97);
          assert.equal(queries.length, speed.mock.calls.length);
          assert.ok(queries.every(({ rates }) => rates));
          assert.equal(new Set(queries.map(({ second }) => second)).size, queries.length);
          assert.equal(queries[0]!.second, 0);
          assert.deepEqual(queries.at(-1), { second: 4, rates: true, side: "left" });
          assert.ok(speed.mock.calls.every(([, sample]) => sample.velocities !== null));
          assert.equal(new Set(speed.mock.calls.map(([, , index]) => index)).size, 1);
        } else {
          // The two extent bounds, plus a midpoint for a still span, read each link.
          assert.equal(queries.length, 0);
          const limit = (kind === "still" ? 3 : 2) * count * links.length;
          costs.push([prepare.mock.calls.length, speed.mock.calls.length, Math.max(0, linkReads - limit)]);
        }
      }
    }
    assert.deepEqual(costs, Array.from({ length: 4 }, () => [0, 0, 0]));
    assert.deepEqual(chosen, [[0], [0]]);
  } finally {
    speed.mockRestore();
    prepare.mockRestore();
  }
});

test("refuses a disjoint hold before preparing any playback", (): void => {
  for (const count of [8, 16]) {
    const motion = post(0);
    const holds = Array.from({ length: count }, (_, i) => ({
      subject: "outside", start: i + 5, end: i + (i === count - 1 ? 5 : 6),
    }));
    const prepare = vi.spyOn(AutoMovieKinematicsMotionPlaying, "prepare");
    try {
      const result = AutoMovieFilmOperations.stateless().attention({
        motion, subjects: ["post"], interval: motion.interval, holds,
      });
      assert.ok(!result.success);
      assert.deepEqual(result.errors.map(({ segments, reason }) => [segments, reason]),
        [[["holds", count - 1], "This hold has no positive duration."]]);
      assert.equal(prepare.mock.calls.length, 0);
    } finally {
      prepare.mockRestore();
    }
  }
});

test("public attention skips irrelevant hold names and reads the selected endpoints once", (): void => {
  for (const count of [8, 16]) {
    let endpoints: number = 0;
    let names: number = 0;
    const holds = Array.from({ length: count }, (_, i) => ({
      get subject(): string { ++names; return "post"; },
      get start(): number { ++endpoints; return i === 0 ? 1.5 : 4 + i; },
      get end(): number { ++endpoints; return i === 0 ? 2.5 : 5 + i; },
    }));
    const motion = post(0);
    const film = AutoMovieFilmOperations.stateless();
    assert.deepEqual([endpoints, names], [0, 0]);
    const found = film.attention({ motion, interval: motion.interval, subjects: ["post"], holds });
    assert.ok(found.success);
    assert.deepEqual(found.value.map(({ start, end }) => [start, end]), [[0, 1.5], [2.5, 4]]);
    assert.deepEqual([endpoints, names], [2 * count, 1]);
  }
});

test("Reuse reached shot moments and subtract attention holds without full rescans", (): void => {
  const costs: number[] = [];
  for (const count of [8, 16]) {
    const motion = post(0);
    const subjects = Array.from({ length: count }, (_, i) => `post${i}`);
    let keys: number = 0;
    const grouped = observe({
      ...motion,
      bodies: subjects.map((id) => ({ ...motion.bodies[0]!, id })),
      orders: [{ interval: motion.interval, bodies: Int32Array.from(subjects.keys()) }],
    }, {
      subjects: [...subjects, subjects[0]!],
      holds: subjects.map((id) => ({
        get subject(): string { ++keys; return id; },
        start: 1.5, end: 2.5,
      })),
    });
    assert.ok(grouped.success);
    assert.deepEqual(grouped.value.map(({ subject, start, end }) => [subject, start, end]),
      subjects.flatMap((id) => [[id, 0, 1.5], [id, 2.5, 4]]));
    costs.push(keys);
  }
  assert.deepEqual(costs, [8, 16]);
});

test("visits each ordered hold endpoint once and clips unsorted touching holds", (): void => {
  const costs: number[] = [];
  for (const count of [8, 16]) {
    const unit: number = 1 / count;
    let endpoints: number = 0;
    const holds = Array.from({ length: count }, (_, i) => ({
      subject: "post",
      get start(): number { ++endpoints; return (2 * i + 1) * unit; },
      get end(): number { ++endpoints; return (2 * i + 2) * unit; },
    }));
    const found = observe(post(0), { shortest: unit, holds });
    assert.ok(found.success);
    assert.deepEqual(found.value.map(({ start, end }) => [start, end]), [
      ...holds.map((_, i) => [2 * i * unit, (2 * i + 1) * unit]),
      [2, 4],
    ]);
    costs.push(endpoints);
  }
  assert.deepEqual(costs, [16, 32]);
  const clipped = observe(post(0), {
    shortest: 0.25,
    holds: [[3, 5], [1, 2], [-1, 0.5], [2, 2.5], [1.25, 1.5]].map(
      ([start, end]) => ({ subject: "post", start: start!, end: end! }),
    ),
  });
  assert.ok(clipped.success);
  assert.deepEqual(clipped.value.map(({ start, end }) => [start, end]), [[0.5, 1], [2.5, 3]]);
});

test("a declared hold is left out, and both thresholds count", (): void => {
  const found: ReturnType<typeof observe> = observe(post(0), {
    holds: [{ subject: "post", start: 1.5, end: 2.5 }, { subject: "other", start: 0, end: 4 }] });
  assert.ok(found.success);
  assert.deepEqual(found.value.map(({ start, end }) => [start, end]), [[0, 1.5], [2.5, 4]]);
  for (const { point } of found.value) assert.ok(Math.hypot(point.x, point.y, point.z) < 1e-9);
});

test("a body is judged only while it exists", (): void => {
  const late: IAutoMovieStagedMotion = existsFrom(post(0), 2);
  const found: ReturnType<typeof observe> = observe(late);
  assert.ok(found.success);
  assert.deepEqual(found.value.map(({ start, end }) => [start, end]), [[2, 4]]);
  const gone: ReturnType<typeof observe> = observe(late, { interval: { start: 0, end: 2 } });
  assert.ok(!gone.success && gone.errors[0]!.reason.includes("does not exist"));
});

/** A loose part of one point, which is enough to move beside a body. */
const CLOTH: IAutoMovieRigLoose = {
  type: "cord", id: "cloth", rest: new Float64Array(3), fixed: [], material: "wood", closed: false,
  radius: 0.001, density: 0.01, stretch: null, bend: 0, twist: 0,
};

test("cloth that moves on a still body is not still", (): void => {
  const motion: IAutoMovieStagedMotion = post(0);
  function draped(speed: number): IAutoMovieStagedMotion {
    return { ...motion, bodies: motion.bodies.map((body) => ({ ...body, rig: { ...body.rig, rig: { ...body.rig.rig, loose: [CLOTH] } }, loose: [{
      part: 0, interval: { start: 0, end: 4 }, step: 4, points: 1, link: 0, error: 0, depth: null,
      places: Float32Array.of(0, 0, 0, 4 * speed, 0, 0), speeds: Float32Array.of(speed, 0, 0, speed, 0, 0) }] })) };
  }
  for (const [speed, count] of [[0.001, 1], [0.5, 0]] as const) {
    const found: ReturnType<typeof observe> = observe(draped(speed));
    assert.ok(found.success);
    assert.equal(found.value.length, count);
  }
});

test("a body without masses is still when nothing of it moves, and else cannot be judged", (): void => {
  const still: ReturnType<typeof observe> = observe(post(0, false));
  assert.ok(still.success && still.value.length === 1);
  const moving: ReturnType<typeof observe> = observe(post(1, false));
  assert.ok(!moving.success && moving.errors[0]!.reason.includes("masses"));
});

test("a question that has no answer is refused at its own field", (): void => {
  for (const [fields, path] of [
    [{ shortest: 0 }, "$input.shortest"], [{ relativeSpeed: -1 }, "$input.relativeSpeed"],
    [{ interval: { start: 0, end: 1 } }, "$input.interval"], [{ interval: { start: 1, end: 5 } }, "$input.interval"],
    [{ holds: [{ subject: "post", start: 2, end: 2 }] }, "$input.holds[0]"], [{ subjects: ["post", "cart"] }, "$input.subjects[1]"],
  ] as const) {
    const refused: ReturnType<typeof observe> = observe(post(0), fields);
    assert.ok(!refused.success);
    assert.deepEqual(refused.errors.map((error) => error.path), [path]);
  }
});

test("multi-subject attention combines static-curve skipping and shared sampling across still, moving and cloth bodies", (): void => {
  const stillBody = post(0).bodies[0]!;
  const movingMotion = post(0.5);
  const movingBody = { ...movingMotion.bodies[0]!, id: "runner" };
  const clothBody = {
    ...stillBody,
    id: "draped",
    rig: { ...stillBody.rig, rig: { ...stillBody.rig.rig, loose: [CLOTH] } },
    loose: [
      {
        part: 0,
        interval: { start: 0, end: 4 },
        step: 4,
        points: 1,
        link: 0,
        error: 0,
        depth: null,
        places: Float32Array.of(0, 0, 0, 2, 0, 0),
        speeds: Float32Array.of(0.5, 0, 0, 0.5, 0, 0),
      },
    ],
  };
  // Offset moving body's curve indices past stillBody's curves.
  const baseMotion = post(0);
  const offset: number = baseMotion.curves.length;
  const remappedMoving = {
    ...movingBody,
    coordinates: Int32Array.from(
      movingBody.coordinates,
      (c: number): number => (c >= 0 ? c + offset : c),
    ),
    placements: movingBody.placements.map((p) =>
      p.type === "free"
        ? { ...p, place: p.place + offset, attitude: p.attitude + offset }
        : p,
    ),
  };
  const combined: IAutoMovieStagedMotion = {
    ...baseMotion,
    curves: [...baseMotion.curves, ...movingMotion.curves],
    bodies: [stillBody, remappedMoving, clothBody],
    orders: [
      {
        interval: baseMotion.interval,
        bodies: Int32Array.of(0, 1, 2),
      },
    ],
  };
  const found = measureStagedAttention({
    motion: combined,
    subjects: ["post", "runner", "draped"],
    interval: { start: 0, end: 4 },
  });
  assert.ok(found.success);
  // Only "post" stays still; "runner" moves and "draped" has moving loose cloth (bails out of static skip).
  assert.deepEqual(
    found.value.map(({ subject, start, end }) => [subject, start, end]),
    [["post", 0, 4]],
  );

  // Asking only for "runner" must never prepare or read the unrequested bystander "draped".
  const readIds: string[] = [];
  const tracked: IAutoMovieStagedMotion = {
    ...combined,
    bodies: combined.bodies.map((body) => ({
      ...body,
      get coordinates(): Int32Array {
        readIds.push(body.id);
        return body.coordinates;
      },
    })),
  };
  const onlyRunner = measureStagedAttention({
    motion: tracked,
    subjects: ["runner"],
    interval: { start: 0, end: 4 },
  });
  assert.ok(onlyRunner.success);
  assert.deepEqual(onlyRunner.value, []);
  assert.deepEqual([...new Set(readIds)], ["runner"]);

  // Positive control: adding "post" reads "post" too and returns its still span.
  readIds.length = 0;
  const both = measureStagedAttention({
    motion: tracked,
    subjects: ["runner", "post"],
    interval: { start: 0, end: 4 },
  });
  assert.ok(both.success);
  assert.equal(both.value.length, 1);
  assert.ok(readIds.includes("runner") && readIds.includes("post"));
  assert.ok(!readIds.includes("draped"));
});
