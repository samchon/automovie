import type { IAutoMovieRigLoose, IAutoMovieRigMass, IAutoMovieStagedMotion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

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
  const costs: number[][] = [];
  const sampledBodies: string[][] = [];
  for (const count of [8, 16]) {
    for (const kind of ["still", "held", "moving"] as const) {
      const base = post(kind === "still" ? 0 : 1);
      const body = base.bodies[0]!;
      const subjects = Array.from({ length: count }, (_, i) => `post${i}`);
      let linkReads: number = 0;
      let massReads: number = 0;
      const massBodies: Set<string> = new Set();
      const motion = {
        ...base,
        bodies: subjects.map((id) => {
          const links = body.rig.rig.links.map((link) => ({
            ...link,
            get id(): string { ++linkReads; return link.id; },
            get mass(): IAutoMovieRigMass | null {
              ++massReads;
              massBodies.add(id);
              return link.mass;
            },
          }));
          return {
            ...body,
            id,
            rig: { ...body.rig, rig: { ...body.rig.rig, links } },
          };
        }),
        orders: [{ interval: base.interval, bodies: Int32Array.from(subjects.keys()) }],
      };
      const film = AutoMovieFilmOperations.stateless();
      const result = film.attention({
        motion, subjects, interval: base.interval,
        holds: kind === "still" ? [] : subjects.slice(kind === "moving" ? 1 : 0)
          .map((subject) => ({ subject, ...base.interval })),
      });
      assert.ok(result.success);
      assert.deepEqual(result.value.map(({ subject, start, end }) => [subject, start, end]),
        kind === "still" ? subjects.map((id) => [id, 0, 4]) : []);
      const linkCount: number = body.rig.rig.links.length;
      if (kind === "moving") {
        // Only the single unheld moving body (post0) triggers playback and mass/speed reads;
        // held bystanders are skipped. Four seconds at 24 Hz takes at most 97 samples plus the final mass check.
        assert.ok(massReads > 0 && massReads <= 98 * linkCount);
        sampledBodies.push([...massBodies]);
      } else {
        // Still and held spans never prepare playback or read link masses for bodySpeed.
        // The two extent bounds, plus a midpoint for a still span, read each link id.
        const limit = (kind === "still" ? 3 : 2) * count * linkCount;
        costs.push([massReads, Math.max(0, linkReads - limit)]);
      }
    }
  }
  assert.deepEqual(costs, Array.from({ length: 4 }, () => [0, 0]));
  assert.deepEqual(sampledBodies, [["post0"], ["post0"]]);
});

test("shares one rig index across moving bodies and samples terminal cuts from the left limit with velocities", (): void => {
  // Shared rig across N moving bodies: rig.rig.links should be indexed once per distinct rig.
  for (const count of [4, 8]) {
    const base = post(0.5);
    const body = base.bodies[0]!;
    let linkIdReads: number = 0;
    const sharedLinks = body.rig.rig.links.map((link) => ({
      ...link,
      get id(): string {
        ++linkIdReads;
        return link.id;
      },
    }));
    const sharedRig = { ...body.rig, rig: { ...body.rig.rig, links: sharedLinks } };
    const subjects = Array.from({ length: count }, (_, i) => `runner${i}`);
    const motion: IAutoMovieStagedMotion = {
      ...base,
      bodies: subjects.map((id) => ({ ...body, id, rig: sharedRig })),
      orders: [{ interval: base.interval, bodies: Int32Array.from(subjects.keys()) }],
    };
    const found = AutoMovieFilmOperations.stateless().attention({
      motion,
      subjects,
      interval: base.interval,
    });
    assert.ok(found.success);
    assert.deepEqual(found.value, []);
    // Bound evaluation reads each link id twice per body at start/end; indexing adds only 1 per link for the shared rig.
    const perBodyExtentReads: number = 2 * body.rig.rig.links.length;
    assert.ok(
      linkIdReads <= count * perBodyExtentReads + body.rig.rig.links.length,
      `expected shared rig indexing, got ${linkIdReads} reads for ${count} bodies`,
    );
  }

  // Terminal left-limit proof without spying: a body with two consecutive pieces [0, 2] (still)
  // and [2, 4] (moving at 2 m/s). At the boundary t = 2 (end of first piece), side:"left" reads
  // speed 0 so [0, 2] is a still span; a buggy right-side read at t = 2 would read speed 2 and break it.
  const template = post(0);
  const placeCurve = template.curves[0]!;
  const attCurve = template.curves[1]!;
  const piecewise: IAutoMovieStagedMotion = {
    ...template,
    curves: [
      {
        kind: "place",
        width: 3,
        times: Float64Array.of(0, 2, 4),
        // Piece 0 ([0, 2]): constant 0 (speed 0 on left limit at t=2).
        // Piece 1 ([2, 4]): x(t) = 2 * (t - 2) (speed 2 on right limit at t=2).
        coefficients: Float64Array.of(
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0,
        ),
      },
      attCurve,
    ],
    bodies: [
      {
        ...template.bodies[0]!,
        exists: [{ start: 0, end: 2 }, { start: 2, end: 4 }],
      },
    ],
  };
  assert.ok(placeCurve.kind === "place");
  const cutResult = AutoMovieFilmOperations.stateless().attention({
    motion: piecewise,
    subjects: ["post"],
    interval: { start: 0, end: 4 },
  });
  assert.ok(cutResult.success);
  assert.deepEqual(
    cutResult.value.map(({ subject, start, end }) => [subject, start, end]),
    [["post", 0, 2]],
  );
});

test("refuses a disjoint hold before preparing any playback", (): void => {
  for (const count of [8, 16]) {
    const base = post(0);
    let bodyReads: number = 0;
    let curveReads: number = 0;
    const motion: IAutoMovieStagedMotion = {
      ...base,
      get bodies(): IAutoMovieStagedMotion["bodies"] {
        ++bodyReads;
        return base.bodies;
      },
      get curves(): IAutoMovieStagedMotion["curves"] {
        ++curveReads;
        return base.curves;
      },
    };
    const holds = Array.from({ length: count }, (_, i) => ({
      subject: "outside", start: i + 5, end: i + (i === count - 1 ? 5 : 6),
    }));
    const result = AutoMovieFilmOperations.stateless().attention({
      motion, subjects: ["post"], interval: base.interval, holds,
    });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ segments, reason }) => [segments, reason]),
      [[["holds", count - 1], "This hold has no positive duration."]]);
    assert.deepEqual([bodyReads, curveReads], [0, 0]);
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

test("partial subject faults preserve valid subject spans alongside original errors and return null on total refusal", (): void => {
  const mixedStill: ReturnType<typeof observe> = observe(post(0), { subjects: ["post", "cart"] });
  assert.ok(!mixedStill.success);
  assert.deepEqual(mixedStill.errors.map((error) => [error.severity, error.path]), [["error", "$input.subjects[1]"]]);
  assert.ok(mixedStill.value !== null);
  assert.equal(mixedStill.value.length, 1);
  assert.equal(mixedStill.value[0]!.subject, "post");

  const mixedMoving: ReturnType<typeof observe> = observe(post(0.5), { subjects: ["post", "cart"] });
  assert.ok(!mixedMoving.success);
  assert.deepEqual(mixedMoving.errors.map((error) => [error.severity, error.path]), [["error", "$input.subjects[1]"]]);
  assert.deepEqual(mixedMoving.value, []);

  const allMissing: ReturnType<typeof observe> = observe(post(0), { subjects: ["cart"] });
  assert.ok(!allMissing.success);
  assert.equal(allMissing.value, null);
  assert.deepEqual(allMissing.errors.map((error) => error.path), ["$input.subjects[0]"]);

  const badInterval: ReturnType<typeof observe> = observe(post(0), { interval: { start: 0, end: 1 } });
  assert.ok(!badInterval.success);
  assert.equal(badInterval.value, null);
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
