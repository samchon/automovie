import type { AutoMovieCompilerSide, IAutoMovieStagedMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { carryMotion } from "../test/carryMotion";
import type { IPlayback } from "./IPlayback";
import type { IPlayedMoment } from "./IPlayedMoment";
import { cutSections } from "./cutSections";
import { momentWithin } from "./momentWithin";
import { openRings } from "./openRings";
import { playMoment } from "./playMoment";
import { prepareStagedMotion } from "./prepareStagedMotion";

test("holder changes open each ring at its cut without rereading the placement list", () => {
  const base = carryMotion(2);
  for (const count of [8, 16]) {
    let visits = 0;
    const interval = { start: 0, end: count };
    const bodies = base.bodies.slice(0, 2).map((body, number) => ({
      ...body, exists: [interval],
      placements: Array.from({ length: count }, (_, start) => ({
        type: "held" as const, body: 1 - number, link: 0, relation: 0, place: 0, attitude: 1,
        get interval() { ++visits; return { start, end: start + 1 }; },
      })),
    }));
    const findings: unknown[] = [];
    const result = openRings(interval, bodies, ({ kind, segments, value, reason }) => {
      assert.ok(reason.startsWith("From " + findings.length + " s on"));
      findings.push([kind, segments, value]);
    });
    assert.deepEqual(findings, Array.from({ length: count }, () => ["cycle", ["bodies", 0], [0, 1]]));
    assert.deepEqual(result.holdings.map(({ holders }) => holders), Array.from({ length: count }, () => [1, -1]));
    assert.ok(result.bodies[1]!.placements.every(({ type }) => type === "free"));
    assert.ok(visits <= 16 * count, String(visits));
  }
});

test("relation cuts retain the same active placements and opened links", () => {
  const base = carryMotion(2);
  const every = base.bodies.map(() => true);
  for (const count of [16, 32]) {
    let visits = 0;
    const next = cutSections({
      ...base,
      bodies: base.bodies.map((body) => ({ ...body, get opened() { ++visits; return body.opened; } })),
      relations: Array.from({ length: count }, (_, i) => ({
        ...base.relations[0]!, interval: { start: i / count, end: (i + 1) / count },
      })),
    }, every, null);
    for (let i = 0; i < count; ++i) {
      assert.deepEqual([...next.sections[i]!.relations], [i]);
      assert.deepEqual(next.sections[i]!.placements, next.sections[0]!.placements);
    }
    assert.ok(visits <= 12 * every.length, String(visits));
  }
});

test("a placement cut reads only the body that changed and reuses unrelated lists", () => {
  const base = carryMotion(2);
  for (const count of [16, 32]) {
    let visits = 0;
    const body = base.bodies[0]!;
    const placements = Array.from({ length: count }, (_, i) => ({
      ...body.placements[0]!, interval: { start: 3 * i / count, end: 3 * (i + 1) / count },
    }));
    const bodies = Array.from({ length: count }, (_, i) => i === 0 ? { ...body, placements } : {
      ...body, get parted() { ++visits; return body.parted; },
    });
    const { sections } = cutSections({
      ...base, bodies, relations: [], orders: [{ interval: base.interval, bodies: Int32Array.from(bodies.keys()) }],
    }, bodies.map(() => true), null);
    assert.equal(sections.length, count);
    assert.ok(visits <= 2 * count, String(visits));
    for (const [i, section] of sections.entries()) {
      assert.equal(section.placements[0], i);
      assert.equal(section.placements[count - 1], 0);
      assert.equal(section.order, sections[0]!.order);
      assert.equal(section.opened, sections[0]!.opened);
      assert.equal(section.parted, sections[0]!.parted);
    }
  }
});

test("a negative placement across a cut excludes the body from the active order on that side", () => {
  const base = carryMotion(2);
  const body = base.bodies[0]!;
  const placements = [
    { ...body.placements[0]!, interval: { start: 0, end: 1 } },
    { ...body.placements[0]!, interval: { start: 2, end: 3 } },
  ];
  const bodies = [{ ...body, placements }, base.bodies[1]!];
  const { sections } = cutSections({
    ...base, bodies, relations: [],
    orders: [{ interval: { start: 0, end: 3 }, bodies: Int32Array.from([0, 1]) }],
  }, [true, true], null);
  assert.equal(sections.length, 3);
  assert.deepEqual([...sections[0]!.order], [0, 1]);
  assert.deepEqual([...sections[1]!.order], [1]);
  assert.deepEqual([...sections[2]!.order], [0, 1]);
  assert.equal(sections[2]!.placements[0], 1);
  assert.equal(sections[1]!.placements[0], -1);
  assert.ok(sections[1]!.parted[0]!.length === 0);
});

test("a selected body needs only the holders on its side of a cut", (): void => {
  const motion: IAutoMovieStagedMotion = carryMotion(2);
  const full: IPlayback = prepareStagedMotion(motion, [true, true, true, true]);
  const one: IPlayback = prepareStagedMotion(motion, [false, false, false, true]);
  const two: IPlayback = prepareStagedMotion(motion, [false, true, false, true]);
  assert.deepEqual(one.begins, full.begins);
  assert.deepEqual(two.begins, full.begins);
  // Body 3 stays on 2. Only between 1 and 2 seconds does 2 ride on 1, which rides on 0.
  const cuts: readonly (readonly [number, AutoMovieCompilerSide, boolean])[] = [
    [2, "right", false], [1, "left", false], [2, "left", true], [1, "right", true],
  ];
  for (const [second, side, held] of cuts) {
    const all: IPlayedMoment = playMoment(full, second, side, true);
    const picked: IPlayedMoment = playMoment(one, second, side, true);
    const both: IPlayedMoment = playMoment(two, second, side, true);
    assert.deepEqual([...all.bodies.keys()], [0, 1, 2, 3]);
    assert.deepEqual([...picked.bodies.keys()], held ? [0, 1, 2, 3] : [2, 3]);
    assert.deepEqual(picked.section.relations, all.section.relations);
    assert.deepEqual(picked.bodies.get(3), all.bodies.get(3));
    assert.deepEqual(both, all);
  }
});

test("a reverse seek reads only active columns and restores only applied terminals", () => {
  const base = carryMotion(2);
  const curves = base.curves.slice();
  const place = base.bodies[3]!.placements[0]!.place;
  curves[place] = {
    ...curves[place]!, times: Float64Array.of(0, 3), coefficients: new Float64Array(12),
    terminal: Float64Array.of(3, 4, 5),
  };
  const motion = { ...base, curves };
  const full = prepareStagedMotion(motion, [true, true, true, true]);
  const one = prepareStagedMotion(motion, [false, false, false, true]);
  assert.ok(one.active);
  let reads = 0, resets = 0;
  const count = (array: Float64Array, visit: () => void) => new Proxy(array, {
    get(target, key) {
      if (typeof key === "string" && /^\d+$/u.test(key)) visit();
      const value = Reflect.get(target, key);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  const counted = {
    ...one, still: count(one.still, () => ++resets),
    active: one.active.map((view) => ({
      ...view,
      groups: view.groups.map((group) => ({
        ...group, coefficients: count(group.coefficients, () => ++reads),
      })),
    })),
  };
  const cursor = new Int32Array(one.groups.length).fill(-1);
  const costs: number[] = [];
  for (const [second, side] of [[3, "right"], [3, "left"], [2, "left"], [1, "left"], [1, "right"]] as const) {
    reads = resets = 0;
    const played = playMoment(counted, second, side, true, cursor);
    assert.deepEqual(played.bodies.get(3), playMoment(full, second, side, true).bodies.get(3));
    const active = new Set<number>();
    for (const [index, body] of motion.bodies.entries()) {
      if (!played.bodies.has(index)) continue;
      const root = body.placements[played.section.placements[index]!]!;
      if (root.place !== place) active.add(root.place);
      active.add(root.attitude);
      for (const curve of body.coordinates) if (curve >= 0) active.add(curve);
    }
    assert.equal(reads, 4 * [...active].reduce((total, curve) => total + curves[curve]!.width, 0));
    costs.push(resets);
  }
  assert.deepEqual(costs, [3, 0, 0, 0, 0]);
});

test("whoever reads one moment alone lays its section and its piece of each curve, with the same bits", (): void => {
  const motion: IAutoMovieStagedMotion = carryMotion(5);
  const every: readonly boolean[] = motion.bodies.map(() => true);
  const full: IPlayback = prepareStagedMotion(motion, every);
  assert.ok(full.sections.length > 1 && full.groups.some(({ times }) => times.length > 2));
  const { start, end } = motion.interval;
  const inner: readonly number[] = Array.from({ length: 8 }, (_, step) => start + ((end - start) * step) / 8);
  for (const second of new Set([...inner, ...full.begins, ...full.groups.flatMap(({ times }) => [...times]), start - 1, end + 1]))
    for (const side of ["left", "right"] as const) {
      const moment = momentWithin(motion.interval, second, side);
      const alone: IPlayback = prepareStagedMotion(motion, every, undefined, moment);
      assert.equal(alone.sections.length, 1);
      for (const { passes, times } of alone.groups) assert.ok(passes > 1 || times.length === 2);
      assert.deepEqual(playMoment(alone, moment.second, moment.side, true), playMoment(full, second, side, true));
    }
});


test("section boundaries read each interval once and retain declaration order on both sides", () => {
  const base = carryMotion(2);
  const every = base.bodies.map(() => true);
  for (const count of [16, 32]) {
    let visits = 0;
    const intervals = Array.from({ length: count }, (_, index) => ({
      start: index * 3 / count,
      end: (index + 1) * 3 / count,
    }));
    const motion: IAutoMovieStagedMotion = {
      ...base,
      orders: intervals.map((interval) => ({
        ...base.orders[0]!,
        get interval() { ++visits; return interval; },
      })),
      relations: [
        ...[...intervals].reverse().map((interval) => ({
          ...base.relations[0]!,
          get interval() { ++visits; return interval; },
        })),
        { ...base.relations[0]!, interval: base.interval },
      ],
    };
    const all = cutSections(motion, every, null);
    assert.equal(visits, count * 2);
    for (const [index, interval] of intervals.entries()) {
      const one = cutSections(motion, every, null, momentWithin(base.interval, interval.start, "right"));
      const hold = all.sections[all.begins.indexOf(interval.start)]!;
      assert.deepEqual([...hold.relations], [count - 1 - index, count]);
      assert.deepEqual(one.sections[0], hold);
      const left = cutSections(motion, every, null, momentWithin(base.interval, interval.end, "left"));
      assert.deepEqual(left.sections[0]!.relations, hold.relations);
    }
  }
});

test("many relations ending and starting at a single cut keep the order of survivors", () => {
  const base = carryMotion(2);
  const all = base.bodies.map(() => true);
  const relations = Array.from({ length: 96 }, (_, index) => ({
    ...base.relations[0]!,
    interval: { start: index % 3 === 0 ? 1 : 0, end: index % 3 === 2 ? 1 : 3 },
  }));
  const { begins, sections } = cutSections({ ...base, relations }, all, null);
  const cut = begins.indexOf(1);
  assert.ok(cut > 0);
  assert.deepEqual([...sections[cut - 1]!.relations], relations.flatMap((one, i) => one.interval.start < 1 ? [i] : []));
  assert.deepEqual([...sections[cut]!.relations], relations.flatMap((one, i) => one.interval.end > 1 ? [i] : []));
});

test("one requested body skips historical holders and searches the active placement by its side", () => {
  const base = carryMotion(2);
  const asked = [false, false, true, false];
  const body = base.bodies[2]!;
  const [first, held, last] = body.placements;
  for (const count of [32, 64]) {
    let visits = 0;
    const placements = Array.from({ length: count }, (_, i) => ({
      ...held!,
      get interval() {
        ++visits;
        return { start: 1 + i / count, end: 1 + (i + 1) / count };
      },
    }));
    const motion = {
      ...base,
      bodies: base.bodies.map((one, i) => i === 2 ? {
        ...body, placements: [first!, ...placements, last!],
      } : one),
    };
    const full = prepareStagedMotion(motion, asked);
    for (const side of ["left", "right"] as const) {
      visits = 0;
      const one = prepareStagedMotion(motion, asked, undefined, { second: 2, side });
      assert.ok(visits <= 10, String(visits));
      const sample = playMoment(one, 2, side, true);
      assert.deepEqual([...sample.bodies.keys()], side === "left" ? [0, 1, 2] : [2]);
      assert.deepEqual(sample.bodies, playMoment(full, 2, side, true).bodies);
      assert.equal(one.curves[first!.place], -1);
      assert.equal(one.curves[held!.place]! >= 0, side === "left");
      assert.equal(one.curves[last!.place]! >= 0, side === "right");
      assert.equal(one.coordinates[0] !== null, side === "left");
    }
  }
});
