import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import { shapeHumanLimb } from "./shapeHumanLimb";
import { spanHumanSkin } from "./spanHumanSkin";
import { tapeHumanSkin } from "./tapeHumanSkin";

/** Whole degrees and marks that lie within four spans of each other at a place, counted from the form alone. */
const liftsAt = (place: number): number => Object.values(HUMAN_ARM_FORM.swellings)
  .filter((mark) => Math.abs(place - mark.place) <= 4 * (place < mark.place ? mark.above : mark.below))
  .reduce((sum, { direction, width }) => sum + Array.from({ length: 360 }, (_, degree) => Math.abs((degree - direction + 540) % 360 - 180))
    .filter((off) => off <= 4 * width).length, 0);

test("two arm tapes reuse their ordered lifts when the radii change", (): void => {
  const counts = [1.5, 2.21].map((place) => [place, liftsAt(place)] as const);
  // Both tapes meet several marks, and none of them meets every mark on every degree.
  for (const [, count] of counts) assert.ok(count > 360 && count < 360 * Object.keys(HUMAN_ARM_FORM.swellings).length, `${count}`);
  const marks: Map<number, shapeHumanLimb.ITerms> = new Map();
  const heights = Object.fromEntries(Object.keys(HUMAN_ARM_FORM.swellings).map((name, i) => [name, i % 2 ? -2 : 3]));
  for (const radius of [50, 52]) {
    const skin = shapeHumanLimb(HUMAN_ARM_FORM, HUMAN_ARM_FORM.stations.map(() => radius), heights);
    for (const [place, count] of counts) {
      const before = marks.get(place);
      let reads: number = 0;
      const supplied: shapeHumanLimb.ITerms | undefined = before && {
        starts: before.starts,
        get values(): Float64Array {
          ++reads;
          return before.values;
        },
      };
      const { radii: measured, terms } = skin.sample(place, supplied);
      const direct: Float64Array = measured.map((_, degree) => skin.radius(place, degree));
      assert.deepEqual(measured, direct);
      assert.equal(tapeHumanSkin(measured), tapeHumanSkin(direct));
      for (const axis of [0, 90]) assert.equal(spanHumanSkin(measured, axis), spanHumanSkin(direct, axis));
      assert.ok(terms);
      assert.equal(reads, before ? count : 0);
      if (before) assert.equal(terms, supplied);
      else {
        assert.equal(terms.values.length, count);
        marks.set(place, terms);
      }
    }
  }
  assert.equal(marks.size, 2);
  const changed = shapeHumanLimb(HUMAN_ARM_FORM, HUMAN_ARM_FORM.stations.map(() => 52),
    Object.fromEntries(Object.keys(heights).map((name) => [name, 0])));
  const { radii, terms } = changed.sample(1.5);
  assert.notDeepEqual(terms?.values, marks.get(1.5)!.values);
  assert.deepEqual(radii, radii.map((_, degree) => changed.radius(1.5, degree)));
});

test("each side of a mark is read only on first use across the fit", (): void => {
  const reads: [number, number] = [0, 0];
  const crest = {
    place: 1, direction: 0, height: 0.1, width: 20,
    get above(): number {
      ++reads[0];
      return 0.25;
    },
    get below(): number {
      ++reads[1];
      return 0.5;
    },
  };
  const form = { ...HUMAN_ARM_FORM, swellings: { crest } };
  const heights = { crest: 3 };
  const lifts = shapeHumanLimb.prepareLifts(form.swellings, heights);
  const plain = { ...form, swellings: { crest: { place: 1, direction: 0, height: 0.1, width: 20, above: 0.25, below: 0.5 } } };
  for (const [place, radius] of [[1, 40], [1.25, 42], [0.9, 40], [0.8, 42]] as const) {
    const radii = form.stations.map(() => radius);
    const skin = shapeHumanLimb(form, radii, heights, undefined, lifts);
    assert.deepEqual(skin.sample(place).radii, shapeHumanLimb(plain, radii, heights).sample(place).radii);
    assert.deepEqual(reads, [place < 1 ? 1 : 0, 1]);
  }
});

test("two stations of one fit share angular bells and keep their own heights", (): void => {
  const swellings = {
    crest: { place: 1, direction: -4, height: 0.1, above: 0.25, below: 0.5, width: 8, paired: true },
    dimple: { place: 1, direction: 356.5, height: 0.1, above: 0.5, below: 0.25, width: 10.125 },
  } as const;
  const form = { ...HUMAN_ARM_FORM, swellings };
  const heights = { crest: 3, dimple: -1 };
  const lifts = shapeHumanLimb.prepareLifts(swellings, heights);
  const make = (radius: number) => shapeHumanLimb(form, form.stations.map(() => radius), heights, undefined, lifts);
  const skin = make(40);
  skin.radius(1, 0);
  assert.equal(lifts.columns.length, 0);
  const first = skin.sample(1);
  const columns = lifts.columns.slice();
  assert.equal(columns.length, 3);
  // Each end at four spans still counts. The crest crosses zero,
  // its reflection does not, and the dimple overlaps the crest.
  assert.deepEqual(columns[0]!.spans, [0, 29, 324, 360]);
  assert.deepEqual(columns[1]!.spans, [152, 217]);
  assert.deepEqual(columns[2]!.spans, [0, 38, 316, 360]);
  const changed = make(42);
  const second = changed.sample(1.25);
  assert.notDeepEqual(first.terms!.values, second.terms!.values);
  for (let i = 0; i < columns.length; ++i) assert.equal(lifts.columns[i], columns[i]);
  assert.deepEqual(first.radii, first.radii.map((_, degree) => skin.radius(1, degree)));
  assert.deepEqual(second.radii, second.radii.map((_, degree) => changed.radius(1.25, degree)));
});

test("axis rays use the fitted bells in order and keep both rear bearings distinct", (): void => {
  const swellings = {
    bump: { place: 1, direction: 0.9, height: 0.1, above: 0.1, below: 0.2, width: 43 },
    pair: { place: 0.25, direction: 0, height: 0.1, above: 0.1, below: 0.1, width: 22.5, paired: true as const },
  };
  const form = {
    stations: [0, 1, 2].map((place) => ({ place, girth: {}, ratio: 1, square: 0, side: 0, front: 0 })),
    reach: { from: 0, root: 0, to: 2, depth: 0 },
    swellings,
  };
  const heights = { bump: 35, pair: -2 };
  const radii = [50, 50, 50];
  const lifts = shapeHumanLimb.prepareLifts(swellings, heights);
  // The paired mark is present at four widths even though its value
  // there is zero. Beyond the cutoff the other side is absent.
  assert.deepEqual(lifts.axesAt[2]!.slice(1), [0, 0]);
  assert.equal(lifts.axesAt[1]![2], -1);
  let reads = 0;
  const axesAt = lifts.axesAt.map((axis) => new Proxy(axis, {
    get(target, key) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
      return Reflect.get(target, key);
    },
  }));
  const drawn = shapeHumanLimb(form, radii, heights, undefined, { ...lifts, axesAt });
  const measured = shapeHumanLimb(form, radii, heights);
  for (const [place, active] of [[0.25, 2], [0.625, 3], [1, 1]] as const) {
    const tape = measured.sample(place).radii;
    reads = 0;
    for (const direction of [0, 90, 180, 270])
      assert.equal(drawn.radius(place, direction), tape[direction]);
    drawn.radius(place, 45.5);
    assert.equal(reads, 4 * active);
  }
  // On a circle the negative rear ray is equivalent to rotating
  // this single active peak by a quarter turn onto the side.
  const rotated = shapeHumanLimb({
    ...form, swellings: { bump: { ...swellings.bump, direction: 90.9 } },
  }, radii, heights);
  assert.equal(drawn.radius(1, -90), rotated.sample(1).radii[0]);
  assert.notEqual(drawn.radius(1, -90), drawn.radius(1, 270));
  assert.equal(lifts.columns.length, 0);
});

test("the same tape skips every lift until the back of its section changes", (): void => {
  const heights = Object.fromEntries(Object.keys(HUMAN_ARM_FORM.swellings).map((name) => [name, 2]));
  const place = 2.21;
  const make = (behind: number) => shapeHumanLimb({
    ...HUMAN_ARM_FORM,
    stations: HUMAN_ARM_FORM.stations.map((s) => s.place === place ? { ...s, behind } : s),
  }, HUMAN_ARM_FORM.stations.map(() => 50), heights);
  const first = make(1).sample(place);
  let lifts = 0;
  const terms = {
    starts: first.terms!.starts,
    get values(): Float64Array {
      ++lifts;
      return first.terms!.values;
    },
  };
  const previous = { ...first, terms };
  const same = make(1).sample(place, terms, previous);
  assert.equal(lifts, 0);
  assert.deepEqual(same.radii, first.radii);
  const wider = make(1.1);
  const next = wider.sample(place, terms, same);
  assert.equal(lifts, first.terms!.values.length);
  assert.ok(next.radii[270]! > first.radii[270]!);
  assert.deepEqual(next.radii, next.radii.map((_, degree) => wider.radius(place, degree)));
});
