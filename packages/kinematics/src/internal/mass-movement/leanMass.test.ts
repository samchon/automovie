import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagedCurve, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { standCurve } from "../curve-writing/standCurve";
import { watchHost } from "../test/watchHost";
import type { IMassCourse } from "./IMassCourse";
import type { IMassLean } from "./IMassLean";
import type { IMassPoint } from "./IMassPoint";
import type { IMassWorld } from "./IMassWorld";
import type { IMovingContact } from "./IMovingContact";
import { clampMassPlace } from "./clampMassPlace";
import { cutCurveNumbers } from "./cutCurveNumbers";
import { layMassCourse } from "./layMassCourse";
import { leanBase } from "./leanBase";
import { leanMass } from "./leanMass";
import { listRegionCorners } from "./listRegionCorners";
import { listPressureCuts } from "./listPressureCuts";
import { measureRegionReserve } from "./measureRegionReserve";
import { outlineMassRegion } from "./outlineMassRegion";
import { prepareLevelFrame } from "./prepareLevelFrame";
import { readMassCourses } from "./readMassCourses";
import { readPressure } from "./readPressure";

const ZERO = { x: 0, y: 0, z: 0 } as const;

interface IClosingSample {
  readonly second: number;
  readonly rate: number;
  readonly place: number;
  readonly speed: number;
}

function makeWorld(near: number = 1e-12): IMassWorld {
  return {
    frame: prepareLevelFrame({ x: 0, y: 1, z: 0 }),
    gravity: { x: 0, y: -9.81, z: 0 },
    fall: 9.81,
    tolerance: 1e-4,
    near,
    fine: near,
    close: 1e-6,
  };
}

function makeCourse(inner: IAutoMovieStagedCurve): IMassCourse {
  return {
    stretches: [
      {
        source: {
          phase: 0,
          interval: { start: 0, end: 1 },
          mass: 70,
          applied: [],
          inner,
          contacts: [
            {
              at: {
                relation: 0,
                normal: { x: 0, y: 1, z: 0 },
                corners: [
                  { x: -0.2, y: 0, z: -0.2 },
                  { x: 0.2, y: 0, z: -0.2 },
                  { x: 0.2, y: 0, z: 0.2 },
                  { x: -0.2, y: 0, z: 0.2 },
                ],
                habit: null,
                friction: 0.8,
                most: null,
                pull: 0,
                share: null,
                force: null,
              },
              moves: null,
            },
          ],
        },
        begin: 0,
        end: 1,
        joins: [],
        pushes: [],
        holders: [],
        law: "borne",
      },
    ],
    start: { place: { x: 0, y: 1, z: 0 }, rate: ZERO },
    end: { place: { x: 0, y: 1, z: 0 }, rate: ZERO },
    wants: [],
    base: null,
  };
}

test.each([-1, 1])("a change of support preserves both position ranges in direction %i", (sign) => {
  const course = makeCourse({
    kind: "place", width: 3, times: Float64Array.of(0, 1.5), coefficients: new Float64Array(12),
  });
  const one = course.stretches[0]!;
  const patch = (relation: number, x: number, z: number) => ({
    moves: null,
    at: {
      ...one.source.contacts[0]!.at, relation,
      corners: [-0.03, 0.03].flatMap((dx) => [-0.06, 0.06].map((dz) => ({
        x: sign * x + dx, y: 0, z: z + dz,
      }))),
    },
  });
  const kept = patch(1, -0.1, 0);
  const phases = [
    { begin: 0, end: 0.4, contacts: [patch(0, 0.1, 0), kept] },
    { begin: 0.4, end: 0.85, contacts: [kept] },
    { begin: 0.85, end: 1.5, contacts: [kept, patch(2, 0.1, 0.12)] },
  ];
  const stretches = phases.map(({ begin, end, contacts }, phase) => ({
    ...one, begin, end, source: { ...one.source, phase, interval: { start: begin, end }, contacts },
  }));
  const wish = (second: number, place: number, tolerance?: number) => ({
    second, rank: 1, weight: 1,
    along: [{
      direction: { ...ZERO, x: sign }, place,
      ...(tolerance === undefined ? {} : { within: { least: place - tolerance, most: place + tolerance } }),
    }],
  });
  const wants = [wish(0.4, -0.1, 0.0228), wish(0.625, -0.09), wish(0.85, 0.07, 0.0572), wish(1.5, 0.12)];
  const ways = leanMass({
    ...course, stretches, wants, start: { place: { ...ZERO, y: 0.52 }, rate: ZERO }, end: null,
  }, { ...makeWorld(), tolerance: 0.001 }, () => []);
  assert.ok(Math.abs(ways[0]!.read(0, "right").rate.x) < 0.00005);
  for (const [index, second, target, tolerance] of [[0, 0.4, -0.1, 0.0228], [1, 0.85, 0.07, 0.0572]] as const) {
    const left = ways[index]!.read(second, "left");
    const right = ways[index + 1]!.read(second, "right");
    assert.ok(Math.abs(sign * left.place.x - target) <= tolerance, JSON.stringify(left));
    assert.ok(Math.abs(left.place.x - right.place.x) < 1e-12);
    assert.ok(Math.abs(left.rate.x - right.rate.x) < 1e-12);
  }
});

test("a repeated contact unloads at the final cut on the outgoing side only", () => {
  const world = makeWorld();
  const course = makeCourse(standCurve("place", [0, 0, 0], { start: 0, end: 1 }));
  const stretch = course.stretches[0]!;
  const contact = stretch.source.contacts[0]!;
  const load: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 0.25),
    coefficients: Float64Array.of(8, 4, 0, 0),
    terminal: Float64Array.of(0),
    repeats: { count: 2, rise: Float64Array.of(2) },
  };
  const contacts = [{ ...contact, at: { ...contact.at, force: 8 }, load }];
  const loaded = { ...stretch, source: { ...stretch.source, contacts } };
  assert.deepEqual(listPressureCuts(loaded, world.near)?.active, [0.25, 0.5]);
  for (const [second, left, right] of [[0.5, 11, 2], [0.25, 9, 10], [0, 8, 8], [0.75, 2, 2]] as const) {
    const read = (side: "left" | "right") =>
      readPressure(loaded, second, side, course.start.place, [], world.frame).contacts[0]!.force;
    assert.equal(read("right"), right);
    assert.equal(read("left"), left);
  }
  assert.deepEqual(cutCurveNumbers(load, { begin: 0.5, end: 1 }), [[2, 0, 0, 0]]);
});

function preferredCourse(habit: readonly IAutoMovieVector3[], placed: boolean): IMassCourse {
  const interval = { start: 0, end: 1 };
  const course = makeCourse(standCurve("place", [0, 0, 0], interval));
  const stretch = course.stretches[0]!;
  const pad = stretch.source.contacts[0]!.at;
  const floor = { position: ZERO, rotation: { ...ZERO, w: 1 } };
  const down = { position: ZERO, rotation: { ...ZERO, x: 1, w: 0 } };
  const patches: IMovingContact["patches"] = {
    motions: [null, null],
    tolerance: 1e-4,
    sites: [
      { at: floor, site: null, solid: null },
      {
        at: down, solid: null,
        site: {
          id: "sole", on: { type: "link", id: "foot", frame: down },
          surface: { type: "patch", outline: pad.corners }, habit,
        },
      },
    ],
  };
  const contact: IMovingContact = {
    at: { ...pad, habit },
    moves: null,
    ...(placed && { patches }),
  };
  // The horizontal force and vertical moment together require a round search.
  const applied = [{
    statement: 1,
    force: standCurve("place", [1, 0, 0], interval),
    moment: standCurve("place", [0, 1, 0], interval),
  }];
  return {
    ...course,
    stretches: [{ ...stretch, source: { ...stretch.source, contacts: [contact], applied } }],
  };
}

function preferredSquare(radius: number): IAutoMovieVector3[] {
  return [
    { x: -radius, y: 0, z: -radius }, { x: radius, y: 0, z: -radius },
    { x: radius, y: 0, z: radius }, { x: -radius, y: 0, z: radius },
  ];
}

// Stop at the next pressure request so later solver passes cannot warm the reader.
function firstFootprint(course: IMassCourse, world: IMassWorld) {
  const stop = new Error("next pressure");
  let requests = 0;
  const observed = watchHost(Map.prototype, "set", () => watchHost(Math, "sqrt", () => {
    assert.throws(() => leanMass(course, world, () => {
      if (++requests === 2) throw stop;
      return [];
    }), (error) => error === stop);
  }));
  const records = observed.calls.filter(([key]) => key === "0/right/0");
  assert.equal(records.length, 1);
  const region = records[0]![1] as Parameters<typeof clampMassPlace>[1][number];
  assert.ok(region.whole.sides.length > 0);
  return { region, roots: observed.value.calls.length };
}

test.each([0.1, 0.0005])("a wished patch of radius %s resolves its preference only on later demand", (radius) => {
  const world = makeWorld();
  const points = preferredSquare(radius);
  const course = preferredCourse(points, true);
  const eager = firstFootprint(course, world);
  const pending = firstFootprint(course, { ...world, ownedFrame: world.frame });
  assert.deepEqual(pending.region.whole, eager.region.whole);
  assert.ok(pending.roots < eager.roots);
  const inside = { x: 0.15, z: 0 };
  const wished = watchHost(Math, "sqrt", () =>
    clampMassPlace(inside, [pending.region], "wished", world.close));
  assert.deepEqual(wished.value, inside);
  assert.equal(wished.calls.length, 0);
  for (const point of points) point.x += 1;
  const kept = watchHost(Math, "sqrt", () =>
    clampMassPlace(inside, [pending.region], "kept", world.close));
  assert.deepEqual(kept.value, clampMassPlace(inside, [eager.region], "kept", world.close));
  assert.ok(kept.calls.length > 0);
  const repeated = watchHost(Math, "sqrt", () => pending.region.habit);
  assert.equal(repeated.calls.length, 0);
  assert.deepEqual(repeated.value, eager.region.habit);
  // At most μ N √2 r of yaw can be carried within this square.
  if (radius === 0.0005) {
    assert.equal(repeated.value, null);
    assert.deepEqual(kept.value, inside);
  } else {
    assert.ok(repeated.value);
    assert.ok(kept.value.x < inside.x);
  }
  assert.deepEqual(clampMassPlace(inside, [pending.region], "inner", world.close),
    clampMassPlace(inside, [eager.region], "inner", world.close));
});

test("metered preferred patches charge both outlines before the next sample", () => {
  const world = makeWorld();
  const course = preferredCourse(preferredSquare(0.1), true);
  const charges: string[] = [];
  const metered: IMassWorld = {
    ...world,
    work: {
      debit: (kind, count = 1) => { charges.push(`${kind}/${count}`); },
      reserve: () => () => undefined,
    },
  };
  const eager = firstFootprint(course, metered);
  const expected = charges.splice(0);
  assert.ok(expected.filter((one) => one === "operations/5").length >= 2);
  const result = firstFootprint(course, { ...metered, ownedFrame: world.frame });
  assert.deepEqual(charges, expected);
  assert.equal(result.roots, eager.roots);
  const read = watchHost(Math, "sqrt", () => result.region.habit);
  assert.equal(read.calls.length, 0);
  assert.deepEqual(read.value, eager.region.habit);
  assert.deepEqual(charges, expected);
  const refused = new Error("second outline");
  const before: string[] = [];
  let outlines = 0;
  assert.throws(() => leanMass(course, {
    ...world, ownedFrame: world.frame,
    work: {
      reserve: () => () => undefined,
      debit: (kind, count = 1) => {
        before.push(`${kind}/${count}`);
        if (kind === "operations" && count === 5 && ++outlines === 2) throw refused;
      },
    },
  }, () => []), (error) => error === refused);
  assert.deepEqual(before, expected.slice(0, before.length));
});

test("a custom preferred outline reader can refuse before any deferred demand", () => {
  const world = makeWorld();
  const stretch = preferredCourse(preferredSquare(0.1), true).stretches[0]!;
  const centre = { ...ZERO, y: 1 };
  const pressure = readPressure(stretch, 0, "right", centre, [], world.frame);
  const refusal = new Error("reader refused");
  const events: string[] = [];
  assert.throws(() => outlineMassRegion(
    stretch, 0, "right", centre, ZERO, ZERO, [], true, world,
    () => {
      events.push("read");
      throw refusal;
    },
    pressure,
    (read) => {
      events.push("defer");
      return read;
    },
  ), (error) => error === refusal);
  assert.deepEqual(events, ["read"]);
});

test("a borrowed preferred origin is read before the next sample, including its last throwing access", () => {
  const world = makeWorld();
  const stock = { ...world, ownedFrame: world.frame };
  const points = preferredSquare(0.1);
  const events: string[] = [];
  let failAt = 0;
  const failure = new Error("origin");
  const origin = points[0]!;
  points[0] = {
    ...origin,
    get x() {
      events.push("x");
      if (events.length === failAt) throw failure;
      return origin.x;
    },
  };
  const course = preferredCourse(points, false);
  const eager = firstFootprint(course, world);
  const count = events.length;
  assert.ok(count > 0);
  events.length = 0;
  const retained = firstFootprint(course, stock);
  assert.equal(events.length, count);
  const initial = origin.x;
  origin.x = initial - 1;
  assert.deepEqual(retained.region.habit, eager.region.habit);
  assert.equal(events.length, count);
  origin.x = initial;
  events.length = 0;
  failAt = count;
  let requests = 0;
  assert.throws(() => leanMass(course, stock, () => {
    ++requests;
    return [];
  }), (error) => error === failure);
  assert.equal(requests, 1);
  assert.equal(events.length, count);
});

test("preferred patches preserve both limits of a changed load and the full lean", () => {
  const world = makeWorld();
  const course = preferredCourse(preferredSquare(0.1), true);
  const stretch = course.stretches[0]!;
  const force: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times: Float64Array.of(0, 0.5, 1),
    coefficients: Float64Array.from([1, -1].flatMap((value) => [
      value, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ])),
  };
  const applied = [{ ...stretch.source.applied[0]!, force }];
  const input = { ...course, stretches: [{ ...stretch, source: { ...stretch.source, applied } }] };
  const solve = (active: IMassWorld) => {
    const findings: number[] = [];
    const [way] = leanMass(input, {
      ...active, unresolvedPressure: (second) => { findings.push(second); },
    }, () => []);
    assert.ok(way);
    const { read, ...data } = way;
    return {
      findings, data,
      samples: [0, 0.25, 0.5, 0.75, 1].flatMap((second) => [
        read(second, "left"), read(second, "right"),
      ]),
    };
  };
  const eager = solve(world);
  assert.ok(eager.data.seconds.includes(0.5));
  assert.deepEqual(solve({ ...world, ownedFrame: world.frame }), eager);
});

test.each([8, 16])("%i pressure samples share contact and force reads across both footprint outlines", (count) => {
  const world = makeWorld();
  const interval = { start: 0, end: 1 };
  const course = makeCourse(standCurve("place", [0, 0, 0], interval));
  const stretch = course.stretches[0]!;
  const pad = stretch.source.contacts[0]!.at;
  const habit = pad.corners.map(({ x, z }) => ({ x: x / 2, y: 0, z: z / 2 }));
  const force: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times: Float64Array.of(0, 0.5, 1),
    coefficients: Float64Array.from([4, 8].flatMap((value) => [
      0, 0, 0, 0, -value, 0, 0, 0, 0, 0, 0, 0,
    ])),
  };
  const applied = [
    { statement: 1, force, moment: null, at: standCurve("place", [0.125, 0, 0], interval) },
    { statement: 2, force: standCurve("place", [0, -2, 0], interval), moment: null },
  ];
  const contacts = [{ at: { ...pad, habit }, moves: null }];
  const direct = { ...stretch, source: { ...stretch.source, contacts, applied } };
  assert.deepEqual(listPressureCuts(direct, world.near), { stated: [], found: [0.5], active: [0.5] });
  let forces = 0;
  let footprints = 0;
  const counted = {
    ...direct,
    source: {
      ...direct.source,
      applied: applied.map((one) => ({ ...one, get force() { ++forces; return one.force; } })),
      get contacts() { ++footprints; return contacts; },
    },
  };
  const burdens = [{ force: { ...ZERO, y: -1 }, place: { ...ZERO, x: -0.25 } }];
  const centre = { ...ZERO, y: 1 };
  for (let i = 0; i < count; ++i) {
    const side = i % 2 ? "left" : "right";
    const push = side === "left" ? 4 : 8;
    const sample = readPressure(counted, 0.5, side, centre, burdens, world.frame);
    assert.equal(sample.applied.y, -push - 2);
    assert.equal(sample.force.y, -push - 3);
    assert.equal(sample.moment.z, 0.25 - 0.125 * push);
    assert.equal(sample.fixed, push + 1);
    for (const preferred of [false, true]) {
      const region = outlineMassRegion(
        counted, 0.5, side, centre, ZERO, ZERO, burdens, preferred, world, undefined, sample,
      );
      assert.ok(region);
      const expected = listRegionCorners(region.sides, world.close);
      const first = watchHost(Array.prototype, "slice", () => region.corners);
      assert.ok(expected.length);
      assert.deepEqual(first.value, expected);
      assert.equal(first.calls.length, 0);
      assert.deepEqual(region, outlineMassRegion(direct, 0.5, side, centre, ZERO, ZERO, burdens, preferred, world));
      const reserve = measureRegionReserve(region, centre, world.close).reserve;
      assert.ok(preferred ? reserve < 0.15 : reserve > 0.15);
    }
  }
  assert.equal(forces, 2 * count);
  assert.equal(footprints, count);
});

test.each([8, 16])("a pressure fit over %i stretches reads each side of the lift once", (count) => {
  const base = makeCourse({
    kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12),
  });
  const one = base.stretches[0]!;
  const stretches = Array.from({ length: count }, (_, phase) => {
    const begin = phase / count;
    const end = (phase + 1) / count;
    return { ...one, begin, end, source: { ...one.source, phase, interval: { start: begin, end } } };
  });
  const clock = Array.from({ length: count * 4 + 1 }, (_, k) => k / (count * 4));
  const run = (rise: number, seconds: number[]) => {
    let reads = 0;
    let knots = 0;
    const seen = new Set<string>();
    const ways = leanMass({
      ...base, stretches,
      wants: [{ rank: 1, weight: 1, second: 0.5, along: [{ direction: { ...ZERO, z: 1 }, place: 0.1 }] }],
    }, makeWorld(), () => [], {
      seconds: new Proxy(seconds, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++knots;
          return Reflect.get(target, key);
        },
      }),
      read: (second, side) => {
        ++reads;
        seen.add(second + side);
        return {
          place: { ...ZERO, y: 1 + rise * second * (1 - second) },
          rate: { ...ZERO, y: rise * (1 - 2 * second) },
        };
      },
    });
    const before = reads;
    const samples = ways.map((way, i) => {
      assert.ok(way);
      return [way.seconds, way.read((i + 1) / count, "left"), way.read(i / count, "right")];
    });
    assert.equal(reads, before);
    assert.ok(seen.has("0.5left") && seen.has("0.5right"));
    return { samples, reads, distinct: seen.size, knots };
  };
  const original = run(0.1, clock);
  const edited = run(-0.1, clock);
  assert.notDeepEqual(edited.samples, original.samples);
  assert.deepEqual(run(0.1, clock.slice().reverse()).samples, original.samples);
  assert.deepEqual([original.reads, original.knots], [original.distinct, clock.length]);
});

test.each([-1, 1])("a recorded base follows a pressure pulse between its keys in direction %i", (sign) => {
  const base: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12),
  };
  base.coefficients[4] = 1;
  const course = makeCourse(base);
  const stretch = course.stretches[0]!;
  const pad = stretch.source.contacts[0]!.at;
  const begin = 0.415;
  const end = 0.423;
  const contacts = [-1, 1].map((side, relation): AutoMovieKinematicsMassMovement.IContact => ({
    moves: null,
    at: {
      ...pad, relation, share: 0.5,
      corners: pad.corners.map(({ x, z }) => ({ x: sign * side * 0.1 + x / 8, y: 0, z })),
    },
    load: {
      kind: "scalar", width: 1, times: Float64Array.of(0, begin, end, 1),
      coefficients: Float64Array.of(0.5, 0, 0, 0, 0.5 + 0.4 * side, 0, 0, 0, 0.5, 0, 0, 0),
    },
  }));
  const world = makeWorld();
  // A calculated load knot survives writing, without being promoted to
  // a declared pressure boundary. Both kinds still partition the fit.
  const force: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times: Float64Array.of(0, 0.25, 0.75, 1),
    coefficients: new Float64Array(36),
  };
  const loaded = {
    ...stretch,
    source: { ...stretch.source, inner: null, contacts, applied: [{ statement: 2, force, moment: null }] },
  };
  assert.deepEqual(listPressureCuts(loaded, world.near), {
    stated: [begin, end], found: [0.25, 0.75], active: [0.25, begin, end, 0.75],
  });
  const recorded = layMassCourse({ ...course, base, stretches: [loaded] }, world, [], () => []);
  assert.deepEqual(recorded.stated, [0, begin, end, 1]);
  for (const second of [0.25, begin, end, 0.75]) assert.ok(recorded.seconds.includes(second));
  const [way] = leanBase({
    ...course, base, stretches: [{ ...stretch, source: { ...stretch.source, inner: null, contacts } }],
  }, base, world, () => []);
  assert.ok(way);
  for (const t of [begin, end]) {
    assert.ok(way.seconds.includes(t));
    for (const side of ["left", "right"] as const) {
      const dt = side === "left" ? -1e-7 : 1e-7;
      const { place, rate } = way.read(t, side);
      const acceleration = (way.read(t + dt, side).rate.x - rate.x) / dt;
      const pressure = sign * (place.x - acceleration / world.fall);
      const loaded = t === begin ? side === "right" : side === "left";
      assert.ok(Math.abs(pressure - (loaded ? 0.08 : 0)) <= 0.025 + world.tolerance,
        JSON.stringify({ t, side, pressure }));
    }
  }
});

test.each([-1, 1])("the contacts bear only the residual shear of a short push in direction %i", (sign) => {
  const begin = 3 / 16;
  const end = begin + 1 / 64;
  const friction = 0.08;
  const world = makeWorld();
  const coefficients = new Float64Array(36);
  const force: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times: Float64Array.of(0, begin, end, 1), coefficients,
  };
  const course = makeCourse(force);
  const stretch = course.stretches[0]!;
  const contacts = stretch.source.contacts.map((one) => ({ ...one, at: { ...one.at, friction } }));
  const push = sign * 0.86;
  coefficients[12] = push * stretch.source.mass;
  const applied = [{ statement: 0, force, moment: null }];
  const [way] = leanMass({
    ...course, stretches: [{ ...stretch, source: { ...stretch.source, inner: null, contacts, applied } }],
  }, world, () => []);
  assert.ok(way);
  for (const t of [begin, end]) {
    assert.ok(way.seconds.includes(t));
    for (const side of ["left", "right"] as const) {
      const dt = side === "left" ? -1e-6 : 1e-6;
      const acceleration = (way.read(t + dt, side).rate.x - way.read(t, side).rate.x) / dt;
      const active = t === begin ? side === "right" : side === "left";
      const shear = acceleration - (active ? push : 0);
      assert.ok(Math.abs(shear) <= world.fall * friction, JSON.stringify({ t, side, shear }));
    }
  }
});

test.each(["left", "right"] as const)("a short torque peak on the %s of an inner knot stays within friction", (side) => {
  const peak = 3 / 16;
  const span = 1 / 64;
  const from = side === "left" ? peak - span : peak;
  const torque = 77;
  const coefficients = new Float64Array(36);
  // The angular momentum is continuous. Its rate ramps from 0 to 77 Nm
  // or back to 0, entirely between the ordinary pressure samples.
  coefficients[13] = side === "left" ? 0 : torque;
  coefficients[14] = (side === "left" ? torque : -torque) / (2 * span);
  coefficients[24] = torque * span / 2;
  const course = makeCourse({
    kind: "place", width: 3, times: Float64Array.of(0, from, from + span, 1), coefficients,
  });
  const stretch = course.stretches[0]!;
  const friction = 0.08;
  const contacts = stretch.source.contacts.map((one) => ({ ...one, at: { ...one.at, friction } }));
  const world = makeWorld();
  let checked = 0;
  const [way] = leanMass({
    ...course, stretches: [{ ...stretch, source: { ...stretch.source, contacts } }],
  }, world, (second, at) => {
    if (second === peak && at === side) ++checked;
    return [];
  });
  assert.ok(way);
  assert.ok(checked > 0);
  const dt = side === "left" ? -1e-6 : 1e-6;
  const before = way.read(peak, side).rate;
  const after = way.read(peak + dt, side).rate;
  const x = (after.x - before.x) / dt;
  const z = (after.z - before.z) / dt;
  assert.ok(Math.sqrt(x * x + z * z) <= friction * world.fall, JSON.stringify({ x, z }));
});

test.each([
  ["left", "constant"], ["right", "constant"], ["left", "linear"], ["right", "linear"],
] as const)("a short unloading ramp on the %s of a torque peak uses its own lift (%s acceleration)", (side, shape) => {
  const peak = 3 / 16;
  const span = 1 / 64;
  const sign = side === "left" ? -1 : 1;
  const from = side === "left" ? peak - span : peak;
  const torque = 58;
  const coefficients = new Float64Array(36);
  coefficients[13] = side === "left" ? 0 : torque;
  coefficients[14] = -sign * torque / (2 * span);
  coefficients[24] = torque * span / 2;
  const course = makeCourse({
    kind: "place", width: 3, times: Float64Array.of(0, from, from + span, 1), coefficients,
  });
  const stretch = course.stretches[0]!;
  const friction = 0.08;
  const contacts = stretch.source.contacts.map((one) => ({ ...one, at: { ...one.at, friction } }));
  const world = makeWorld();
  const drop = 4;
  // The cubic returns to rest in one piece. Even averaging over
  // just that piece would miss the drop at its first instant.
  const linear = shape === "linear";
  for (const width of linear ? [1 / 32768] : [1 / 32768, 1 / 16384, 1 / 4096]) {
    const [way] = leanMass({
      ...course, stretches: [{ ...stretch, source: { ...stretch.source, contacts } }],
    }, world, () => [], {
      seconds: [0, peak, peak + sign * width, ...(linear ? [] : [peak + 2 * sign * width]), 1].sort((a, b) => a - b),
      read: (second) => {
        const t = Math.min(linear ? width : 2 * width, Math.max(0, sign * (second - peak)));
        if (linear) return {
          place: { ...ZERO, y: 1 - drop * t * t * (0.5 - t / (3 * width)) },
          rate: { ...ZERO, y: -sign * drop * t * (1 - t / width) },
        };
        const u = Math.max(0, t - width);
        return {
          place: { ...ZERO, y: 1 - drop * (t * t - 2 * u * u) / 2 },
          rate: { ...ZERO, y: -sign * drop * (t - 2 * u) },
        };
      },
    });
    assert.ok(way);
    const dt = sign * width / (linear ? 512 : 64);
    const a = way.read(peak, side).rate;
    const b = way.read(peak + dt, side).rate;
    const shear = Math.hypot((b.x - a.x) / dt, (b.z - a.z) / dt);
    assert.ok(shear <= friction * (world.fall - drop), String(shear / (world.fall - drop)));
  }
});

test.each([
  [6.5, 0.12, 0.1],
  // Only the lighter side misses. There is no earlier correction to trigger another pass.
  [8.5, 0.04, 0.04],
] as const)("the lighter side of a lift change can run out of pressure before the side with more shear (drop %s)", (drop, x, z) => {
  const world = makeWorld();
  const turning = { x: -17, y: 0, z: 1 };
  const course = makeCourse({
    kind: "place", width: 3, times: Float64Array.of(0, 0.5, 1),
    coefficients: Float64Array.of(
      0, -17, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0,
      -8.5, -17, 0, 0, 0, 0, 0, 0, 0.5, 1, 0, 0,
    ),
  });
  const [way] = leanMass({
    ...course,
    wants: [{
      second: 0.5, rank: 1, weight: 1,
      along: [
        { direction: { ...ZERO, x: 1 }, place: x },
        { direction: { ...ZERO, z: 1 }, place: z },
      ],
    }],
  }, world, () => [], {
    // A short dip starts halfway through the turn and ends at rest.
    seconds: [0, 0.5, 2 / 3, 5 / 6, 1],
    read: (second) => {
      const t = Math.max(0, second - 0.5);
      const u = Math.max(0, second - 2 / 3);
      const v = Math.max(0, second - 5 / 6);
      return {
        place: { ...ZERO, y: 1 - drop * (t * t - 3 * u * u + 3 * v * v) / 2 },
        rate: { ...ZERO, y: -drop * (t - 3 * u + 3 * v) },
      };
    },
  });
  assert.ok(way);
  for (const dt of [-1e-6, 1e-6]) {
    const side = dt < 0 ? "left" : "right";
    const point = way.read(0.5, side);
    const rate = way.read(0.5 + dt, side).rate;
    const centre = { ...point.place, y: 1 };
    const change = {
      x: (rate.x - point.rate.x) / dt,
      y: dt < 0 ? 0 : -drop,
      z: (rate.z - point.rate.z) / dt,
    };
    const region = outlineMassRegion(course.stretches[0]!, 0.5, side, centre, change, turning, [], false, world);
    assert.ok(region);
    const { reserve } = measureRegionReserve(region, centre, world.close);
    assert.ok(reserve >= -world.tolerance, JSON.stringify({ side, reserve }));
  }
});

test.each([8, 16])("Check how uneven hull sampling affects the chosen support center at %i points", (count) => {
  const inner: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times: Float64Array.of(0, 2), coefficients: new Float64Array(12),
  };
  const base = makeCourse(inner);
  const initial = base.stretches[0]!;
  const pad = initial.source.contacts[0]!.at;
  for (const sign of [-1, 1]) {
    const up = sign === 1 ? { x: 0, y: 1, z: 0 } : { x: 0, y: 0.8, z: 0.6 };
    const frame = prepareLevelFrame(up);
    const world = { ...makeWorld(), frame, gravity: frame.leave({ ...ZERO, y: -9.81 }) };
    // The entire crown adds at most 1 mm to a symmetric 400 mm long sole.
    // Its area is at most 1/400 of the rectangle's, all within 201 mm of centre.
    const pressure = (crown: number) => {
      let readings = 0;
      const seen = new Set<string>();
      const corner = (x: number, z: number) => frame.leave({ x, y: 0, z: z * sign });
      const contacts = [
        [corner(-0.2, -0.2), corner(0.2, -0.2)],
        Array.from({ length: count }, (_, i) => {
          const u = 2 * i / (count - 1) - 1;
          return corner(0.2 * u, 0.2 + crown * (1 - u * u));
        }),
      ];
      const stretches: IMassCourse["stretches"] = [0, 1].map((phase) => ({
        ...initial, begin: phase, end: phase + 1,
        source: {
          ...initial.source, phase, interval: { start: phase, end: phase + 1 }, inner: null,
          contacts: (phase ? contacts : [pad.corners.map(frame.leave)]).map((corners, relation) => ({
            moves: null, at: { ...pad, relation, corners, normal: up },
          })),
          reaches: Array.from({ length: phase + 1 }, (_, branch) => ({
            middle: inner, span: 2, fixed: true, branch,
          })),
        },
      }));
      const result = leanMass({
        ...base, stretches, end: null,
        wants: [{ second: 0.5, rank: 1, weight: 1, along: [{ direction: { ...ZERO, z: 1 }, place: 0 }] }],
      }, world, (second, side) => {
        ++readings;
        const key = second + side;
        assert.ok(!seen.has(key), key);
        seen.add(key);
        return [];
      });
      const before = readings;
      const read = result[1]!.read(2, "left");
      const centre = read.place.z + read.rate.z / Math.sqrt(world.fall);
      assert.ok(before > 0);
      // Both ends of each stretch and the two sides of the one wish.
      const boundaries = [...seen].filter((key) => /^(0|0\.5|1|2)(left|right)$/.test(key));
      assert.ok(boundaries.length <= 6);
      assert.ok(seen.has("2left"));
      for (let i = count; i >= 0; --i) result[1]!.read(1 + i / count, "left");
      assert.equal(readings, before);
      return centre;
    };
    const plain = pressure(0);
    assert.ok(Math.abs(plain) < world.close, String(plain));
    const raised = pressure(0.001);
    assert.ok(Math.abs(raised) <= 0.201 / 400 + world.close, String(raised));
    assert.equal(pressure(0), plain);
  }
});

test.each([8, 16])("%i new contacts on an existing chain keep the last stated balance", (count) => {
  const middle: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times: Float64Array.of(0, 2), coefficients: new Float64Array(12),
  };
  const course = makeCourse(middle);
  const stretch = course.stretches[0]!;
  const pressure = (added: number) => {
    const stretches = [0, 1].map((phase) => ({
      ...stretch, begin: phase, end: phase + 1,
      source: {
        ...stretch.source, phase, interval: { start: phase, end: phase + 1 }, inner: null,
        reaches: Array.from({ length: 1 + phase * added }, () => ({ middle, span: 2, fixed: true, branch: 1 })),
      },
    }));
    return leanMass({
      ...course, stretches, end: null,
      wants: [{ second: 0.5, rank: 1, weight: 1, along: [{ direction: { ...ZERO, z: 1 }, place: 0.075 }] }],
    }, makeWorld(), () => [])[1]!;
  };
  const planted = pressure(0);
  const extra = pressure(count);
  for (const t of [2, 1.5, 1, 1.75])
    assert.deepEqual(extra.read(t, "left"), planted.read(t, "left"));
});

test.each([[8, 0], [16, 0], [8, 0.125], [16, 0.125]] as const)(
  "%i readings on a steadily lifting deck at %s preserve relative height and pressure", (count, speed) => {
  const world = makeWorld();
  const inner: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12),
  };
  const course = makeCourse(inner);
  const stretch = course.stretches[0]!;
  const solve = (lift: number) => {
    const interval = { start: 0, end: 1 };
    const place = { ...inner, coefficients: Float64Array.of(0, 0, 0, 0, 0, lift, 0, 0, 0, 0, 0, 0) };
    const moves = lift === 0 ? null : {
      body: 1, interval, holder: -1, place, attitude: null, coordinates: [], still: new Float64Array(),
    };
    let contactReads = 0;
    let normalReads = 0;
    const trackedContacts = stretch.source.contacts.map((contact) => ({
      ...contact,
      get moves() {
        ++contactReads;
        return moves;
      },
      get at() {
        ++normalReads;
        return contact.at;
      },
    }));
    const path: IMassCourse = {
      ...course, end: null,
      stretches: [{ ...stretch, source: {
        ...stretch.source, contacts: trackedContacts,
      } }],
      wants: [{ second: 0.5, rank: 1, weight: 1, along: [{ direction: { ...ZERO, z: 1 }, place: 0.05 }] }],
    };
    const base = { ...place, coefficients: place.coefficients.slice() };
    base.coefficients[4] = 1;
    base.coefficients[8] = 0.25;
    let preparations = 0;
    const burdens = () => { ++preparations; return []; };
    const [led] = leanMass(path, world, burdens, {
      seconds: [0, 1],
      read: (second) => ({ place: { ...ZERO, y: 1 + lift * second }, rate: { ...ZERO, y: lift } }),
    });
    const [borne] = leanBase({ ...path, base }, base, world, burdens);
    assert.ok(led && borne);
    const before = preparations;
    const readsBefore = contactReads;
    const normalsBefore = normalReads;
    const answers: IMassPoint[][] = [];
    for (let i = count; i >= 0; --i) {
      const t = i / count;
      answers.push([led.read(t, "left"), borne.read(t, "right")]);
    }
    assert.ok(before > 0 && readsBefore > 0 && normalsBefore > 0);
    assert.equal(preparations, before);
    assert.equal(contactReads, readsBefore);
    assert.equal(normalReads, normalsBefore);
    return answers;
  };
  const up = solve(speed);
  if (speed) {
    const still = solve(0);
    assert.deepEqual(up, still);
    assert.deepEqual(solve(-speed), still);
  }
});

test("a sideways excursion between equal deck positions cannot use the vertical lift", () => {
  // x = t(t - 1/2)(t - 1) vanishes at both ends and the midpoint.
  const place: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(0, 0.5, -1.5, 1, 0, 0.125, 0, 0, 0, 0, 0, 0),
  };
  const course = makeCourse(place);
  const stretch = course.stretches[0]!;
  const moves = {
    body: 1, interval: stretch.source.interval, holder: -1, place,
    attitude: null, coordinates: [], still: new Float64Array(),
  };
  const path = { ...course, stretches: [{
    ...stretch, source: { ...stretch.source, contacts: stretch.source.contacts.map((one) => ({ ...one, moves })) },
  }] };
  assert.deepEqual(leanMass(path, makeWorld(), () => []), [null]);
  assert.deepEqual(leanBase(path, place, makeWorld(), () => []), [null]);
});

test.each([0, -0.125, 0.125])("a support offset by %d preserves the attainable component of entry speed", (x) => {
  const base = makeCourse({
    kind: "place", width: 3, times: Float64Array.of(0, 0.5), coefficients: new Float64Array(12),
  });
  const stretch = base.stretches[0]!;
  const { at } = stretch.source.contacts[0]!;
  const corners = [x - 0.05, x + 0.05].flatMap((side) =>
    [-0.125, 0.2].map((z) => ({ x: side, y: 0, z })));
  const world = { ...makeWorld(), gravity: { ...ZERO, y: -1 }, fall: 1 };
  const calls: string[] = [];
  const [lean] = leanMass({
    ...base, end: null,
    stretches: [{
      ...stretch, end: 0.5, source: {
        ...stretch.source, inner: null, interval: { start: 0, end: 0.5 },
        contacts: [{ moves: null, at: { ...at, corners, friction: 1 } }],
      },
    }],
    wants: [{ second: 0.25, rank: 1, weight: 1, along: [{ direction: { ...ZERO, z: 1 }, place: 0.01 }] }],
  }, world, (second, side) => { calls.push(second + side); return []; });
  const count = calls.length;
  const start = lean!.read(0, "right");
  const mid = lean!.read(0.25, "right");
  assert.ok(Math.abs(start.rate.z) <= world.tolerance, JSON.stringify(start.rate));
  // Integrate pressure on the near edge until 0.25 then a ramp to the kept inner edge at 0.1.
  const residual = 0.075 + 0.025 * (AutoMovieGeometryMath.exp(-0.25) - AutoMovieGeometryMath.exp(-0.5)) / 0.25;
  assert.ok(Math.abs(start.rate.x - Math.sign(x) * residual) <= world.tolerance);
  // From rest a pressure no farther back than -0.125 bounds the forward motion.
  const coshQuarter = 0.5 * (AutoMovieGeometryMath.exp(0.25) + AutoMovieGeometryMath.exp(-0.25));
  assert.ok(mid.place.z <= 0.125 * (coshQuarter - 1) + world.tolerance);
  assert.deepEqual(lean!.read(0, "right"), start);
  assert.ok(count > 0 && count <= 4);
  assert.equal(new Set(calls).size, count);
  assert.equal(calls.length, count);
});

test.each([[1, false], [-1, false], [1, true], [-1, true]] as const)(
  "a newly planted chain shares the standing load in direction %i with incoming speed %s", (sign, moving) => {
  const middle = (z: number): IAutoMovieStagedCurve => ({
    kind: "place", width: 3, times: Float64Array.of(0, 2),
    coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, z, 0, 0, 0),
  });
  const base = makeCourse(middle(0));
  const initial = base.stretches[0]!;
  const stretches: IMassCourse["stretches"] = [0, 1].map((phase) => {
    const supports = phase ? [0, (moving ? 1 : 0.2) * sign] : [0];
    const begin = phase ? (moving ? 0.25 : 1) : 0;
    const end = begin + (!phase && moving ? 0.25 : 1);
    return {
      ...initial, begin, end,
      source: {
        ...initial.source, phase, interval: { start: begin, end }, inner: null,
        contacts: supports.map((z, relation) => {
          const { at } = initial.source.contacts[0]!;
          return { moves: null, at: { ...at, relation, friction: 1, corners: moving ? [{ ...ZERO, z }] : at.corners.map((p) => ({ ...p, z: p.z + z })) } };
        }),
        reaches: supports.map((z) => ({ middle: middle(z), span: 2, fixed: true })),
      },
    };
  });
  // With unit gravity and height, integrate exp(-t) p(t) for pressure
  // through (.25, 0), (.75, .75), (1.25, .5), constant thereafter.
  // The first support is a point, so c(t) = speed sinh(t) before .25.
  const rise = 1 - AutoMovieGeometryMath.exp(-0.5);
  const speed = moving ? sign * AutoMovieGeometryMath.exp(-0.25) * (1 - AutoMovieGeometryMath.exp(-1) + rise * rise) / 2 : 0;
  const second = moving ? 0.125 : 0.5;
  const place = speed * 0.5 * (AutoMovieGeometryMath.exp(second) - AutoMovieGeometryMath.exp(-second));
  const course: IMassCourse = {
    ...base, stretches, end: null, start: { ...base.start, rate: { ...ZERO, z: speed } },
    wants: [{ second, rank: 1, weight: 1, along: [{ direction: { ...ZERO, z: 1 }, place }] }],
  };
  const world = moving ? { ...makeWorld(), gravity: { ...ZERO, y: -1 }, fall: 1 } : makeWorld();
  const path = leanMass(course, world, () => []);
  const initialRate = path[0]!.read(0, "right").rate.z;
  assert.ok(Math.abs(initialRate - speed) <= world.tolerance, String(initialRate));
  assert.ok(Math.abs(path[0]!.read(second, "right").place.z - place) <= world.tolerance);
  const read = path[1]!.read(stretches[1]!.end, "left");
  const resting = read.place.z + read.rate.z / Math.sqrt(world.fall);
  assert.ok(Math.abs(resting - sign * (moving ? 0.5 : 0.1)) < world.close, String(resting));
});

test("a mass that goes from one support to the next outlines each of them once at a second", (): void => {
  const course: IMassCourse = makeCourse({
    kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12),
  });
  const [first] = course.stretches;
  // Each step lies 0.2 m further on, so two supports that follow each other share half of their length.
  const stretches: IMassCourse["stretches"] = [0, 1, 2].map((step) => ({
    ...first!, begin: step, end: step + 1,
    source: {
      ...first!.source, phase: step, interval: { start: step, end: step + 1 }, inner: null,
      contacts: first!.source.contacts.map((contact) => ({
        ...contact, at: { ...contact.at, corners: contact.at.corners.map((corner) => ({ ...corner, z: corner.z + 0.2 * step })) },
      })),
    },
  }));
  const asked: string[] = [];
  const leans = leanMass(
    { ...course, stretches, end: { place: { x: 0, y: 1, z: 0.4 }, rate: ZERO } },
    makeWorld(),
    (second, side) => {
      asked.push(`${second}/${side}`);
      return [];
    },
  );
  assert.ok(leans.every((lean) => lean !== null));
  assert.ok(asked.length > 0);
  assert.deepEqual([...asked].sort(), [...new Set(asked)].sort());
});

test.each([
  { name: "rest", rate: 0, half: 0.2 },
  { name: "rest on a short foot", rate: 0, half: 0.045 },
  { name: "a speed that carries it beyond its place", rate: 0.5, half: 0.2 },
])("a mass sets off from $name as it stands there, gets to its place and keeps the load on its support", ({ rate, half }): void => {
  const course: IMassCourse = makeCourse({
    kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12),
  });
  const world: IMassWorld = makeWorld();
  const [place, wished]: readonly [number, number] = [0.1, 1];
  const [lean]: readonly (IMassLean | null)[] = leanMass({
    ...course,
    stretches: course.stretches.map((stretch) => ({
      ...stretch, end: 2,
      source: {
        ...stretch.source, interval: { start: 0, end: 2 }, inner: null,
        // The support reaches as far beyond the place that is wanted as it does behind the begin.
        contacts: stretch.source.contacts.map((contact) => ({
          ...contact, at: { ...contact.at, corners: contact.at.corners.map(({ x, y, z }) => ({ x, y, z: z < 0 ? -half : place + half })) },
        })),
      },
    })),
    start: { ...course.start, rate: { ...ZERO, z: rate } },
    end: null,
    wants: [{ second: wished, rank: 1, weight: 1, along: [{ direction: { ...ZERO, z: 1 }, place }] }],
  }, world, (): [] => []);
  assert.ok(lean);
  const begun: IMassPoint = lean.read(0, "right");
  assert.ok(Math.abs(begun.rate.z - rate) < world.tolerance, `it begins with ${begun.rate.z} m/s`);
  assert.ok(Math.abs(lean.read(wished, "left").place.z - place) < world.tolerance, `it gets to ${lean.read(wished, "left").place.z} m`);
  const beside: number = 1e-5;
  const loads: readonly number[] = Array.from({ length: 80 }, (_, index) => {
    const second: number = (index + 0.5) / 40;
    const bend: number = (lean.read(second + beside, "left").rate.z - lean.read(second - beside, "right").rate.z) / (2 * beside);
    return lean.read(second, "left").place.z - bend / world.fall;
  });
  assert.ok(loads.every((load) => load > -half - world.tolerance && load < place + half + world.tolerance), JSON.stringify(loads));
});

test("a friction correction reuses only its unchanged unmetered boundary solve", (): void => {
  // At unit height the capture point entry / omega fits inside 28 mm.
  // But c'' = omega²(c - p), c(0) = 0 and c(T) + c'(T) / omega = 0
  // give c'(0) = omega² integral exp(-omega t) p(t) dt. Even sustained
  // pressure at the edge supplies less than 0.07 m/s in half a second.
  const entry: number = 0.08;
  const halfWidth: number = 0.028;
  const refused: Error = new Error("terminal boundary refused");
  function follow(
    duration: number,
    alternate: number,
    metered: boolean,
    refuse: boolean = false,
    offset: number = 0,
  ) {
    const world: IMassWorld = makeWorld();
    const omega: number = Math.sqrt(world.fall);
    const fade: number = AutoMovieGeometryMath.exp(-omega * duration);
    const incoming: number = offset === 0 ? entry : omega * offset * (1 - fade) / (1 + fade);
    const coefficients = new Float64Array(12);
    if (offset !== 0) coefficients[9] = -70 * world.fall * offset;
    const course: IMassCourse = makeCourse({
      kind: "place", width: 3, times: Float64Array.of(0, duration), coefficients,
    });
    const stretch = course.stretches[0]!;
    const contact = stretch.source.contacts[0]!;
    let boundaries: number = 0;
    let reads: number = 0;
    let pending: boolean = false;
    const paid: number[] = [];
    const charges: string[] = [];
    const observer: NonNullable<IMassWorld["work"]> = {
      reserve: () => {
        assert.ok(!pending, "the boundary solve is charged before gain workspace");
        return () => undefined;
      },
      debit: (kind, count = 1) => {
        if (pending) {
          assert.equal(kind, "operations");
          paid.push(count);
          pending = false;
        }
        charges.push([boundaries, kind, count].join("/"));
      },
    };
    // Each boundary pass requests its observer even when none is installed.
    // Count the same request with and without a change of signed zero.
    Object.defineProperty(world, "work", {
      get: () => {
        ++reads;
        return metered ? observer : undefined;
      },
    });
    const [lean] = leanMass({
      ...course,
      start: { place: course.start.place, rate: { ...ZERO, x: incoming } },
      end: {
        place: { x: 0, y: 1, z: -0 },
        get rate(): IAutoMovieVector3 {
          ++boundaries;
          if (refuse && boundaries === 5) throw refused;
          pending = metered;
          return { x: offset === 0 ? 0 : -incoming, y: 0, z: boundaries % 2 ? -0 : alternate };
        },
      },
      stretches: [{
        ...stretch, end: duration,
        source: {
          ...stretch.source, interval: { start: 0, end: duration },
          contacts: [{
            ...contact,
            at: {
              ...contact.at, friction: 0.01,
              corners: offset === 0
                ? contact.at.corners.map(({ x, y, z }) => ({ x: x < 0 ? -halfWidth : halfWidth, y, z }))
                : contact.at.corners,
            },
          }],
        },
      }],
    }, world, () => [], {
      seconds: [0, duration],
      read: () => ({ place: course.start.place, rate: ZERO }),
    });
    assert.ok(lean);
    const { read, ...record } = lean;
    const samples = [0, ...lean.seconds, duration].map((second) => [
      read(second, "left"), read(second, "right"),
    ]);
    assert.deepEqual(samples[0]![1]!.place, ZERO);
    if (offset === 0) {
      assert.ok(entry / omega < halfWidth);
      assert.ok(omega * halfWidth * (1 - fade) < entry - world.tolerance);
      assert.ok(samples[0]![1]!.rate.x < entry - world.tolerance);
    }
    if (metered) assert.equal(paid.length, boundaries);
    return { reads, charges, paid, result: { record, samples, boundaries } };
  }

  // At 1/8 s the whole span is shorter than half a pendulum time.
  // At 1/2 s the initial aiming solve must add pressure nodes.
  for (const duration of [0.125, 0.5]) {
    const ordinary = follow(duration, -0, true);
    const reused = follow(duration, -0, false);
    const changed = follow(duration, +0, false);
    const signed = follow(duration, +0, true);
    assert.deepEqual(reused.result, ordinary.result);
    assert.deepEqual(changed.result, signed.result);
    assert.deepEqual(ordinary.charges, signed.charges);
    assert.equal(changed.result.boundaries, reused.result.boundaries);
    assert.ok(ordinary.result.boundaries >= 5);
    // The initial law is one piece. Aiming partitions at 0.5 / sqrt(g)
    // seconds or less, giving four pieces in half a second.
    assert.deepEqual(ordinary.paid.slice(0, 2), [1, duration === 0.5 ? 4 : 1]);
    assert.ok(reused.reads < changed.reads, "a changed terminal sign requires another boundary pass");
    if (duration === 0.5) assert.ok(reused.result.record.seconds.length > 0);
    const shifted = follow(duration, 0.01, false);
    assert.deepEqual(shifted.result, follow(duration, 0.01, true).result);
  }
  assert.throws(() => follow(0.125, -0, false, true), (error) => error === refused);

  // A constant pitching moment adds p = 0.05 m to the effective load.
  // With centred pressure, c(t) = p (1 - cosh(omega (t - T/2)) / cosh(omega T/2))
  // meets both endpoints and opposite rates, so the first solve needs no aim.
  // Even the midpoint needs p / cosh(omega T/2) > 0.01 shear per unit lift.
  // Correction adds that midpoint, then aiming refines the previous two pieces.
  const refined = follow(0.5, -0, true, false, 0.05);
  assert.deepEqual(refined.paid.slice(0, 3), [1, 2, 4]);
  assert.deepEqual(follow(0.5, -0, false, false, 0.05).result, refined.result);
});

test("as a mass sinks and rises each change of lift acts on the loads that steer it", (): void => {
  const course: IMassCourse = makeCourse({
    kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12),
  });
  const world: IMassWorld = makeWorld();
  const [lean] = leanMass({
    ...course,
    end: null,
    wants: [{ second: 0.5, rank: 1, weight: 1, along: [{ direction: { ...ZERO, z: 1 }, place: 0.06 }] }],
  }, world, () => [], {
    seconds: [0, 0.5, 1],
    read: (second) => {
      // An eighth of a metre in half a second. The acceleration ranges from -3 to 3 m/s².
      const t: number = Math.min(second, 1 - second);
      return {
        place: { ...ZERO, y: 1 - 1.5 * t * t + 2 * t * t * t },
        rate: { ...ZERO, y: (6 * t * t - 3 * t) * (second < 0.5 ? 1 : -1) },
      };
    },
  });
  assert.ok(lean);
  const start: IMassPoint = lean.read(0, "right");
  const middle: IMassPoint = lean.read(0.5, "left");
  assert.ok(Math.abs(start.rate.z) < world.tolerance, `begins with ${start.rate.z} m/s`);
  assert.ok(Math.abs(middle.place.z - 0.06) < world.tolerance, `reaches ${middle.place.z} m`);
});

test("a mass gets to each place where it is wanted, though its way slows down there", (): void => {
  const course: IMassCourse = makeCourse({
    kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12),
  });
  const world: IMassWorld = makeWorld();
  const height: number = 0.52;
  // Straight ways between these places would cut the corner at 3 s by 0.02 m.
  const places: readonly (readonly [second: number, place: number])[] = [[3, 0.96], [3.555, 1.04]];
  const [lean]: readonly (IMassLean | null)[] = leanMass({
    ...course,
    stretches: course.stretches.map((stretch) => ({
      ...stretch, end: 5,
      source: {
        ...stretch.source, interval: { start: 0, end: 5 }, inner: null,
        contacts: stretch.source.contacts.map((contact) => ({
          ...contact, at: { ...contact.at, corners: contact.at.corners.map(({ x, y, z }) => ({ x, y, z: z < 0 ? -0.2 : 1.3 })) },
        })),
      },
    })),
    start: { place: { x: 0, y: height, z: 0 }, rate: { ...ZERO, z: 0.32 } },
    end: null,
    wants: places.map(([second, place]) => ({ second, rank: 1, weight: 1, along: [{ direction: { ...ZERO, z: 1 }, place }] })),
  }, world, (): [] => []);
  assert.ok(lean);
  for (const [second, place] of places)
    assert.ok(Math.abs(lean.read(second, "left").place.z - place) <= world.tolerance, `it is at ${lean.read(second, "left").place.z} m at ${second} s`);
});

test("a mass that falls behind its supports still gets as far aside as is wanted", (): void => {
  const course: IMassCourse = makeCourse({
    kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12),
  });
  const world: IMassWorld = makeWorld();
  const at = (x: number): IMassPoint => ({ place: { x, y: 0.84, z: -0.2 }, rate: ZERO });
  const [lean]: readonly (IMassLean | null)[] = leanMass({
    ...course,
    stretches: course.stretches.map((stretch) => ({
      ...stretch, end: 1,
      source: {
        ...stretch.source, interval: { start: 0, end: 1 }, inner: null,
        contacts: stretch.source.contacts.map((contact) => ({
          ...contact, at: { ...contact.at, corners: [[-0.175, -0.125], [0.175, -0.125], [0.175, 0.2], [-0.175, 0.2]].map(([x, z]) => ({ x: x!, y: 0, z: z! })) },
        })),
      },
    })),
    start: at(0), end: at(0.05),
    wants: [{ second: 0.5, rank: 1, weight: 1, along: [{ direction: { ...ZERO, x: 1 }, place: 0.04 }, { direction: { ...ZERO, z: 1 }, place: -0.2 }] }],
  }, world, (): [] => []);
  assert.ok(lean);
  // Its heels end 0.075 m ahead of it, so it cannot be so far behind, but nothing keeps it from going aside.
  const { x }: IAutoMovieVector3 = lean.read(0.5, "left").place;
  assert.ok(Math.abs(x - 0.04) <= world.tolerance, `it is at ${x} m`);
});

describe("leanMass analytical load parabola", (): void => {
  test("a terminal rate leaves the other axis and a known successor alone", (): void => {
    const source: IMassCourse = makeCourse({
      kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12),
    });
    const world: IMassWorld = makeWorld();
    const start: AutoMovieKinematicsMassMovement.IState = { centre: source.start.place, velocity: ZERO };
    const direction: IAutoMovieVector3 = { ...ZERO, x: 1 };
    const [course]: readonly (IMassCourse | null)[] = readMassCourses([{
      bodies: Int32Array.of(0),
      phases: [source.stretches[0]!.source],
      start, end: null,
      wishes: [
        { second: 1, statement: 0, rank: 1, weight: 1, along: [{ direction, place: 0, rate: 0.1 }] },
        { second: 1, statement: 1, rank: 2, weight: 1, along: [{ direction, place: 0, rate: -1 }] },
      ],
    }], [], [true], world, []);
    assert.ok(course);
    const [moving]: readonly (IMassLean | null)[] = leanMass(course, world, (): [] => []);
    const [known]: readonly (IMassLean | null)[] = leanMass({ ...course, end: source.end }, world, (): [] => []);
    assert.ok(moving && known);
    const { place, rate }: IMassPoint = moving.read(1, "left");
    // A terminal condition fixes the divergent component, not two independent
    // values when the prescribed pressure cannot satisfy both.
    assert.ok(Math.abs(place.x * Math.sqrt(world.fall) + rate.x - 0.1) < 1e-12);
    assert.equal(place.z, 0);
    assert.equal(rate.z, 0);
    assert.deepEqual(known.read(1, "left"), { place: ZERO, rate: ZERO });
  });

  test("a terminal rate carries steady motion through the last support", (): void => {
    const source: IMassCourse = makeCourse({
      kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12),
    });
    // The pressure moves uniformly under the centre. The centre can follow
    // without accelerating, including when the last key is still moving.
    const results: readonly IClosingSample[] = [0.1, -0.08].flatMap((rate: number): IClosingSample[] => {
      const along: readonly AutoMovieKinematicsMassMovement.IAlong[] = [{ direction: { ...ZERO, z: 1 }, place: rate, rate }];
      const [lean]: readonly (IMassLean | null)[] = leanMass({
        ...source,
        start: { ...source.start, rate: { ...ZERO, z: rate } },
        end: null,
        wants: [{ second: 1, rank: 1, weight: 1, along }],
      }, makeWorld(), (): [] => []);
      assert.ok(lean);
      return [0, 0.5, 1].map((second: number): IClosingSample => {
        const point: IMassPoint = lean.read(second, second === 1 ? "left" : "right");
        return { second, rate, place: point.place.z, speed: point.rate.z };
      });
    });
    assert.ok(results.every(({ second, rate, place, speed }: IClosingSample): boolean =>
      Math.abs(place - rate * second) < 1e-12 && Math.abs(speed - rate) < 1e-12), JSON.stringify(results));
  });

  test("never blows up when inner angular momentum has a rate jump near a merged knot or a tiny knot span", (): void => {
    // Piece 0: [0, 0.5] constant rate 0;
    // Piece 1: [0.5, 0.5 + 5e-13] tiny piece dropped by listCuts (`<= near`) with jump in rate;
    // Piece 2: [0.5 + 5e-13, 0.5 + 1e-6] very short piece with moderate rate/curvature;
    // Piece 3: [0.5 + 1e-6, 1.0] smooth continuation.
    const inner: IAutoMovieStagedCurve = {
      kind: "place",
      width: 3,
      times: Float64Array.of(0, 0.5, 0.5 + 5e-13, 0.5 + 1e-6, 1.0),
      coefficients: Float64Array.of(
        // piece 0: L(u) = 0
        0, 0, 0, 0,
        0, 0, 0, 0,
        0, 0, 0, 0,
        // piece 1 (dropped by listCuts): sharp impulse jump in rate
        0, 20, 0, 0,
        0, 0, 0, 0,
        0, -15, 0, 0,
        // piece 2 (1e-6 s span): smooth cubic with modest rate & curvature
        0, 2, 1, 0.5,
        0, 0, 0, 0,
        0, -1.5, -0.5, 0.25,
        // piece 3: smooth continuation
        0, 2, 0, 0,
        0, 0, 0, 0,
        0, -1.5, 0, 0,
      ),
    };

    const leans = leanMass(makeCourse(inner), makeWorld(1e-12), () => []);
    assert.equal(leans.length, 1);
    const lean = leans[0];
    assert.ok(lean !== null && lean !== undefined);

    for (const second of [0, 0.25, 0.5, 0.5 + 5e-7, 0.5 + 1e-6, 0.75, 1.0]) {
      const point = lean.read(second, "right");
      assert.ok(
        point.place.x > -Infinity && point.place.x < Infinity &&
          point.place.z > -Infinity && point.place.z < Infinity &&
          Math.abs(point.place.x) < 1 &&
          Math.abs(point.place.z) < 1,
        `expected bounded CoM lean at ${second}s, got (${point.place.x}, ${point.place.z})`,
      );
    }
  });

  test("a place-only return at the end of a free run uses terminal capture pressure inside support", (): void => {
    const world: IMassWorld = makeWorld();
    const height: number = 0.9;
    const omega: number = Math.sqrt(world.fall / height);
    const heel: number = -0.07;
    const toe: number = 0.14;
    const base: IMassCourse = makeCourse({
      kind: "place", width: 3, times: Float64Array.of(0, 1.1), coefficients: new Float64Array(12),
    });
    const stretch = base.stretches[0]!;
    const makeRecoveryCourse = (end: IMassPoint | null, terminalRate?: number): IMassCourse => ({
      ...base,
      start: { place: { x: 0, y: height, z: 0 }, rate: ZERO },
      end,
      stretches: [{
        ...stretch,
        begin: 0,
        end: 1.1,
        source: {
          ...stretch.source,
          interval: { start: 0, end: 1.1 },
          inner: null,
          contacts: [{
            moves: null,
            at: {
              ...stretch.source.contacts[0]!.at,
              corners: [
                { x: -0.12, y: 0, z: heel },
                { x: 0.12, y: 0, z: heel },
                { x: 0.12, y: 0, z: toe },
                { x: -0.12, y: 0, z: toe },
              ],
            },
          }],
        },
      }],
      wants: [
        { second: 0.5, rank: 1, weight: 1, along: [{ direction: { ...ZERO, z: 1 }, place: -0.026 }] },
        { second: 0.7, rank: 1, weight: 1, along: [{ direction: { ...ZERO, z: 1 }, place: -0.033 }] },
        {
          second: 1.1,
          rank: 1,
          weight: 1,
          along: [{ direction: { ...ZERO, z: 1 }, place: 0, ...(terminalRate !== undefined ? { rate: terminalRate } : {}) }],
        },
      ],
    });

    // Place-only return at t = 1.1 s (no terminal rate, end = null): reaches z = 0 within tolerance
    // while keeping ZMP and terminal capture point strictly inside [heel, toe].
    const [recovered] = leanMass(makeRecoveryCourse(null), world, () => []);
    assert.ok(recovered);
    const atEnd: IMassPoint = recovered.read(1.1, "left");
    assert.ok(Math.abs(atEnd.place.z) <= world.tolerance, `expected return to 0 within ${world.tolerance}, got ${atEnd.place.z}`);
    const capture: number = atEnd.place.z + atEnd.rate.z / omega;
    assert.ok(capture >= heel - world.tolerance && capture <= toe + world.tolerance, `capture point ${capture} outside [${heel}, ${toe}]`);
    const beside: number = 1e-5;
    for (let i = 1; i < 44; ++i) {
      const t = (1.1 * i) / 44;
      const acc = (recovered.read(t + beside, "left").rate.z - recovered.read(t - beside, "right").rate.z) / (2 * beside);
      const zmp = recovered.read(t, "left").place.z - acc / (omega * omega);
      assert.ok(zmp >= heel - 1e-3 && zmp <= toe + 1e-3, `ZMP ${zmp} at ${t}s outside [${heel}, ${toe}]`);
    }

    // Negative control 1: an explicit terminal rate 0 fixes terminal DCM at 0 (c + v/omega = 0).
    const [rested] = leanMass(makeRecoveryCourse(null, 0), world, () => []);
    assert.ok(rested);
    const restedEnd: IMassPoint = rested.read(1.1, "left");
    assert.ok(Math.abs(restedEnd.place.z + restedEnd.rate.z / omega) <= 1e-12, "explicit rate 0 must keep terminal DCM at 0");

    // Negative control 2: explicit end state keeps closes=false and fixes terminal DCM at 0.
    const [fixedEnd] = leanMass(makeRecoveryCourse({ place: { x: 0, y: height, z: 0 }, rate: ZERO }), world, () => []);
    assert.ok(fixedEnd);
    const fixedAtEnd: IMassPoint = fixedEnd.read(1.1, "left");
    assert.ok(Math.abs(fixedAtEnd.place.z + fixedAtEnd.rate.z / omega) <= 1e-12, "explicit end must keep terminal DCM at 0");
  });

  test("a landing before a trailing uncommanded free stretch re-centres over its planted supports", (): void => {
    const world = {
      frame: prepareLevelFrame({ x: 0, y: 1, z: 0 }),
      gravity: { x: 0, y: -9.81, z: 0 },
      fall: 9.81,
      tolerance: 0.001,
      near: 1e-9,
      fine: 1e-6,
      close: 1e-6,
    };
    const height = 0.52;
    const corners = [
      { x: 0.1, y: 0, z: 0.25 },
      { x: -0.1, y: 0, z: 0.25 },
      { x: 0.1, y: 0, z: -0.25 },
      { x: -0.1, y: 0, z: -0.25 },
    ];
    const contacts = corners.map((corner, relation) => ({
      moves: null,
      at: {
        relation,
        corners: [corner],
        normal: { x: 0, y: 1, z: 0 },
        friction: 1,
        most: null,
        share: null,
        force: null,
        habit: null,
        pull: 0,
      },
    }));
    const reaches = corners.map((corner, branch) => ({
      middle: {
        kind: "place" as const,
        width: 3 as const,
        times: Float64Array.of(0, 1.8),
        coefficients: Float64Array.of(
          corner.x, 0, 0, 0,
          0, 0, 0, 0,
          corner.z, 0, 0, 0,
        ),
      },
      span: 0.6,
      fixed: true,
      branch,
    }));
    const buildCourse = (holdOffCentreAtEnd: boolean): IMassCourse => ({
      base: null,
      start: { place: { x: 0, y: height, z: 0 }, rate: ZERO },
      end: null,
      wants: [
        { second: 0.4, rank: 1, weight: 1, along: [{ direction: { x: 1, y: 0, z: 0 }, place: 0 }] },
        { second: 0.85, rank: 1, weight: 1, along: [{ direction: { x: 1, y: 0, z: 0 }, place: 0.05 }] },
        ...(holdOffCentreAtEnd
          ? [{ second: 1.55, rank: 1, weight: 1, along: [{ direction: { x: 1, y: 0, z: 0 }, place: 0.05 }] }]
          : []),
      ],
      stretches: [
        {
          begin: 0, end: 0.65, law: "borne", joins: [], pushes: [], holders: [],
          source: { phase: 0, interval: { start: 0, end: 0.65 }, mass: 20, contacts, reaches, applied: [], inner: null },
        },
        {
          begin: 0.65, end: 1.05, law: "free", joins: [], pushes: [], holders: [],
          source: { phase: 1, interval: { start: 0.65, end: 1.05 }, mass: 20, contacts: [], applied: [], inner: null },
        },
        {
          begin: 1.05, end: 1.55, law: "borne", joins: [], pushes: [], holders: [],
          source: { phase: 2, interval: { start: 1.05, end: 1.55 }, mass: 20, contacts, reaches, applied: [], inner: null },
        },
        {
          begin: 1.55, end: 1.8, law: "free", joins: [], pushes: [], holders: [],
          source: { phase: 3, interval: { start: 1.55, end: 1.8 }, mass: 20, contacts: [], applied: [], inner: null },
        },
      ],
    });
    const omega = Math.sqrt(world.fall / height);

    // Without a wish at 1.55 s, landing before trailing free [1.55, 1.8] re-centres terminal DCM at x = 0
    // (distinct from body position, which approaches 0 exponentially with rate -omega * x).
    const centred = leanMass(buildCourse(false), world, () => []);
    assert.ok(centred[2]);
    const atRelease = centred[2]!.read(1.55, "left");
    const dcm = atRelease.place.x + atRelease.rate.x / omega;
    assert.ok(Math.abs(dcm) <= world.close, `expected terminal DCM near 0, got ${dcm}`);
    // Insert two additional points on the toe edge without changing the support rectangle.
    // Averaging the six vertices would move its centre by 1/12 metre along Z.
    const same = buildCourse(false);
    const uneven = leanMass({
      ...same,
      stretches: same.stretches.map((stretch, index) => index !== 2 ? stretch : {
        ...stretch,
        source: {
          ...stretch.source,
          contacts: contacts.map((contact, i) => i > 1 ? contact : {
            ...contact,
            at: {
              ...contact.at,
              corners: [...contact.at.corners, { x: i === 0 ? 0.03 : -0.03, y: 0, z: 0.25 }],
            },
          }),
        },
      }),
    }, world, () => []);
    for (const [index, second, side] of [
      [1, 1.05, "left"], [2, 1.05, "right"], [2, 1.3, "right"], [2, 1.55, "left"],
    ] as const) {
      const expected = centred[index]!.read(second, side);
      const actual = uneven[index]!.read(second, side);
      for (const axis of ["x", "z"] as const) {
        assert.ok(Math.abs(expected.place[axis] - actual.place[axis]) <= world.close);
        assert.ok(Math.abs(expected.rate[axis] - actual.rate[axis]) <= world.close);
      }
    }
    const toe = uneven[2]!.read(1.55, "left");
    assert.ok(Math.abs(toe.place.z + toe.rate.z / omega) <= world.close);
    assert.ok(
      atRelease.place.x > 0 && atRelease.rate.x < 0,
      `expected body still converging toward centroid 0 with negative velocity, got ${JSON.stringify(atRelease)}`,
    );

    // Negative control: an explicit wish at 1.55 s preserves x = 0.05 and terminal DCM = 0.05 instead of re-centring.
    const held = leanMass(buildCourse(true), world, () => []);
    assert.ok(held[2]);
    const heldRelease = held[2]!.read(1.55, "left");
    assert.ok(Math.abs(heldRelease.place.x - 0.05) <= world.tolerance, `expected wished x=0.05, got ${heldRelease.place.x}`);
    assert.ok(
      atRelease.place.x < heldRelease.place.x - world.tolerance,
      `re-centred release (${atRelease.place.x}) must lie strictly inward of held control (${heldRelease.place.x})`,
    );

    // Post-split flight group (starts in air at 0.90 s with no wishes -> lines.length === 1):
    // landing onto 4 planted feet [1.05, 1.55] before trailing free [1.55, 1.8] follows the exact
    // linear-load LIPM ODE c'' = omega^2 (c - p(t)) with p(t) = p0 (1 - t/T), c(0) = p0, xi(T) = 0,
    // whose closed-form terminal state is c(T) = (p0 / (2 omega T)) (1 - exp(-2 omega T)), c'(T) = -omega c(T).
    const p0 = 0.05;
    const duration = 0.5;
    const exactPlace = (p0 / (2 * omega * duration)) * (1 - AutoMovieGeometryMath.exp(-2 * omega * duration));
    const exactRate = -omega * exactPlace;
    const postSplit: IMassCourse = {
      base: null,
      start: { place: { x: p0, y: height, z: 0 }, rate: ZERO },
      end: null,
      wants: [],
      stretches: [
        {
          begin: 0.9, end: 1.05, law: "free", joins: [], pushes: [], holders: [],
          source: { phase: 0, interval: { start: 0.9, end: 1.05 }, mass: 20, contacts: [], applied: [], inner: null },
        },
        {
          begin: 1.05, end: 1.55, law: "borne", joins: [], pushes: [], holders: [],
          source: { phase: 1, interval: { start: 1.05, end: 1.55 }, mass: 20, contacts, reaches, applied: [], inner: null },
        },
        {
          begin: 1.55, end: 1.8, law: "free", joins: [], pushes: [], holders: [],
          source: { phase: 2, interval: { start: 1.55, end: 1.8 }, mass: 20, contacts: [], applied: [], inner: null },
        },
      ],
    };
    const splitLean = leanMass(postSplit, world, () => []);
    assert.ok(splitLean[1]);
    const splitEnd = splitLean[1]!.read(1.55, "left");
    assert.ok(Math.abs(splitEnd.place.x + splitEnd.rate.x / omega) <= world.close, "post-split flight landing must re-centre terminal DCM to 0");
    assert.ok(
      Math.abs(splitEnd.place.x - exactPlace) <= 1e-12,
      `expected closed-form LIPM terminal place ${exactPlace}, got ${splitEnd.place.x}`,
    );
    assert.ok(
      Math.abs(splitEnd.rate.x - exactRate) <= 1e-11,
      `expected closed-form LIPM terminal rate ${exactRate}, got ${splitEnd.rate.x}`,
    );

    // Any horizontal wish at the landing instant (whether ranked or unranked, such as a
    // terminal hop catch over an asymmetric foot patch) must hold its requested place
    // instead of shifting to the support polygon centroid.
    for (const rank of [Infinity, 1]) {
      const heldLanding = leanMass({
        ...postSplit,
        wants: [{ second: 1.05, rank, weight: 1, along: [{ direction: { x: 1, y: 0, z: 0 }, place: p0 }] }],
      }, world, () => []);
      assert.ok(heldLanding[1]);
      const heldEnd = heldLanding[1]!.read(1.55, "left");
      assert.ok(Math.abs(heldEnd.place.x - p0) <= world.close, `landing wish (rank ${rank}) must hold x=${p0}, got ${heldEnd.place.x}`);
      assert.ok(Math.abs(heldEnd.rate.x) <= world.close, `landing wish (rank ${rank}) must hold zero rate, got ${heldEnd.rate.x}`);
    }
  });

  test("wide quadruped four-contact stance respects Coulomb friction cone when shifting load before a kick (#8517)", (): void => {
    const world = {
      frame: prepareLevelFrame({ x: 0, y: 1, z: 0 }),
      gravity: { x: 0, y: -9.81, z: 0 },
      fall: 9.81,
      tolerance: 0.001,
      near: 1e-9,
      fine: 1e-6,
      close: 1e-6,
    };
    const h: number = 1.0;
    const g: number = world.fall;
    const mu: number = 0.6;
    const hoof = (
      x: number,
      z: number,
      relation: number,
    ): IMassCourse["stretches"][number]["source"]["contacts"][number] => ({
      moves: null,
      at: {
        relation,
        normal: { x: 0, y: 1, z: 0 },
        corners: [
          { x: x - 0.05, y: 0, z: z - 0.05 },
          { x: x + 0.05, y: 0, z: z - 0.05 },
          { x: x + 0.05, y: 0, z: z + 0.05 },
          { x: x - 0.05, y: 0, z: z + 0.05 },
        ],
        friction: mu,
        most: null,
        share: null,
        force: null,
        habit: null,
        pull: 0,
      },
    });
    // Wide 1.6 m quadruped stance: front hooves at z = +0.8 m, rear hooves at z = -0.8 m (|z|/h = 0.8 > mu = 0.6).
    const fourHooves = [
      hoof(-0.25, 0.8, 0),
      hoof(0.25, 0.8, 1),
      hoof(-0.25, -0.8, 2),
      hoof(0.25, -0.8, 3),
    ];
    const threeHooves = [
      hoof(-0.25, 0.8, 0),
      hoof(0.25, 0.8, 1),
      hoof(-0.25, -0.8, 2),
    ];
    // Also add nonzero limb angular momentum rate `inner` pitching during the 4-hoof -> 3-hoof
    // transition (as when a quadruped shifts weight and winds up a hind leg to kick at t = 0.5 s).
    const kickInner = {
      kind: "place" as const,
      width: 3 as const,
      times: Float64Array.of(0, 0.5),
      coefficients: Float64Array.of(
        0, 80, 120, 0,
        0, 0, 0, 0,
        0, 0, 0, 0,
      ),
    };
    const course: IMassCourse = {
      base: null,
      start: { place: { x: 0, y: h, z: 0 }, rate: ZERO },
      end: { place: { x: 0.1, y: h, z: 0.6 }, rate: ZERO },
      wants: [
        {
          second: 0.5,
          rank: 1,
          weight: 1,
          along: [{ direction: { x: 0, y: 0, z: 1 }, place: 0.55 }],
        },
      ],
      stretches: [
        {
          begin: 0,
          end: 0.5,
          law: "borne",
          joins: [],
          pushes: [],
          holders: [],
          source: { phase: 0, interval: { start: 0, end: 0.5 }, mass: 450, contacts: fourHooves, applied: [], inner: kickInner },
        },
        {
          begin: 0.5,
          end: 1.0,
          law: "borne",
          joins: [],
          pushes: [],
          holders: [],
          source: { phase: 1, interval: { start: 0.5, end: 1.0 }, mass: 450, contacts: threeHooves, applied: [], inner: null },
        },
      ],
    };
    const leaned = leanMass(course, world, () => []);
    assert.ok(leaned[0] && leaned[1]);
    // Measure actual horizontal acceleration near t = 0.0, 0.25, and 0.5 (left side of four-hoof stretch):
    // must stay within the Coulomb friction cone ||a_horiz|| <= mu * g!
    const eps: number = 1e-4;
    for (const [t0, t1, side] of [
      [0, eps, "right"],
      [0.25 - eps / 2, 0.25 + eps / 2, "right"],
      [0.5 - eps, 0.5, "left"],
    ] as const) {
      const r0 = leaned[0]!.read(t0, side).rate;
      const r1 = leaned[0]!.read(t1, side).rate;
      const ax: number = (r1.x - r0.x) / eps;
      const az: number = (r1.z - r0.z) / eps;
      const ratio: number = Math.sqrt(ax * ax + az * az) / g;
      assert.ok(
        ratio <= mu + 0.02,
        `at t=${t1} expected horizontal friction ratio <= ${mu}, got ${ratio} (ax=${ax}, az=${az})`,
      );
    }
  });

  test("tightenTurning samples inner knots without inflating pressure checks on dense lift cuts", (): void => {
    const peak = 3 / 16;
    const span = 1 / 64;
    const torque = 77;
    const coefficients = new Float64Array(36);
    coefficients[13] = torque;
    coefficients[14] = -torque / (2 * span);
    coefficients[24] = (torque * span) / 2;
    const base = makeCourse({
      kind: "place",
      width: 3,
      times: Float64Array.of(0, peak, peak + span, 1),
      coefficients,
    });
    const stretch = base.stretches[0]!;
    const friction = 0.08;
    const contacts = stretch.source.contacts.map((one) => ({ ...one, at: { ...one.at, friction } }));
    const world = makeWorld();
    const run = (extraRisingKnots: number): { readonly calls: number; readonly acc: number } => {
      let calls = 0;
      const extra = Array.from({ length: extraRisingKnots }, (_, i) => (i + 1) / (extraRisingKnots + 1));
      const [way] = leanMass(
        { ...base, stretches: [{ ...stretch, source: { ...stretch.source, contacts } }] },
        world,
        () => {
          ++calls;
          return [];
        },
        {
          seconds: [0, ...extra, 1],
          read: (second) => ({
            place: { x: 0, y: 1 + 0.1 * second * (1 - second), z: 0 },
            rate: { x: 0, y: 0.1 * (1 - 2 * second), z: 0 },
          }),
        },
      );
      assert.ok(way);
      const dt = 1e-6;
      const before = way.read(peak, "right").rate;
      const after = way.read(peak + dt, "right").rate;
      const ax = (after.x - before.x) / dt;
      const az = (after.z - before.z) / dt;
      return { calls, acc: Math.sqrt(ax * ax + az * az) };
    };
    const coarse = run(0);
    const dense = run(64);
    assert.equal(dense.calls, coarse.calls, "extra rising knots must not inflate tightenTurning burden probes");
    assert.ok(dense.acc <= friction * world.fall + 1e-3, String(dense.acc));
  });
});
