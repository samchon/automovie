import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import { shapeHumanLimb } from "./shapeHumanLimb";
import { spanHumanSkin } from "./spanHumanSkin";
import { tapeHumanSkin } from "./tapeHumanSkin";

test("two arm tapes reuse 7177 ordered lifts when the radii change", (): void => {
  const marks: Map<number, shapeHumanLimb.ITerms> = new Map();
  const heights = Object.fromEntries(Object.keys(HUMAN_ARM_FORM.swellings).map((name, i) => [name, i % 2 ? -2 : 3]));
  for (const radius of [50, 52]) {
    const skin = shapeHumanLimb(HUMAN_ARM_FORM, HUMAN_ARM_FORM.stations.map(() => radius), heights);
    for (const [place, count] of [[1.5, 3720], [2.21, 3457]] as const) {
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
