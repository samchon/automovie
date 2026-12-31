import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeStageCarriage } from "./AutoMovieArchetypeStageCarriage";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("stage carriage wheel and carriage declare their places, controls and masses", () => {
  const wheel = AutoMovieArchetypeStageCarriage.wheel({
    radius: 0.6,
    boreRadius: 0.04,
    width: 0.09,
    kg: 40,
  });
  const wheelProducts = readPartProducts(compiler, wheel);
  assert.deepEqual(wheelProducts.errors, []);
  assert.ok(wheelProducts.weight !== null && Math.abs(wheelProducts.weight.mass - 40) < 1e-6);
  assert.deepEqual([...(wheelProducts.sites ?? []).map(({ id }) => id)].sort(), ["rim"]);
  const carriage = readPartProducts(compiler, AutoMovieArchetypeStageCarriage.part({
    track: 1.4,
    axleRadius: 0.04,
    chassisWidth: 0.32,
    chassisHeight: 0.24,
    chassisLength: 1.8,
    cradleHeight: 0.2,
    cradleLength: 0.9,
    cradleKg: 50,
    elevationRange: [-6, 14],
    wheelRadius: 0.6,
    wheelWidth: 0.09,
    leftWheel: wheel,
    rightWheel: wheel,
    kg: 200,
  }));
  assert.deepEqual(carriage.errors, []);
  assert.ok(carriage.weight !== null && Math.abs(carriage.weight.mass - 200) < 1e-6);
  assert.deepEqual([...(carriage.sites ?? []).map(({ id }) => id)].sort(), ["elevatingGrip", "leftRim", "rightRim", "trailGrip"]);
  assert.deepEqual(Object.keys(carriage.controls ?? {}).sort(), ["elevation", "leftSpin", "rightSpin"]);
});

test("stage carriage accepts custom matters, shoulder and displayTrim", () => {
  const wheel = AutoMovieArchetypeStageCarriage.wheel({
    radius: 0.6,
    boreRadius: 0.04,
    width: 0.09,
    kg: 40,
  });
  const trim = AutoMovieArchetypeStageCarriage.wheel({
    radius: 0.05,
    boreRadius: 0.01,
    width: 0.01,
    kg: 0.5,
  });
  const carriage = readPartProducts(compiler, AutoMovieArchetypeStageCarriage.part({
    track: 1.4,
    axleRadius: 0.04,
    chassisWidth: 0.32,
    chassisHeight: 0.24,
    chassisLength: 1.8,
    cradleHeight: 0.2,
    cradleLength: 0.9,
    elevationRange: [-6, 14],
    wheelRadius: 0.6,
    wheelWidth: 0.09,
    leftWheel: wheel,
    rightWheel: wheel,
    chassisMatter: "oak",
    cradleMatter: "iron",
    treadMatter: "steel",
    shoulder: 0.015,
    displayTrim: trim,
    kg: 210,
  }));
  assert.deepEqual(carriage.errors, []);
  assert.ok(carriage.weight !== null && Math.abs(carriage.weight.mass - 210) < 1e-6);
  assert.deepEqual([...(carriage.sites ?? []).map(({ id }) => id)].sort(), ["elevatingGrip", "leftRim", "rightRim", "trailGrip"]);
});

test("stage carriage wheel declares counted spokes, spokeRadius and colors.iron tire band", () => {
  const wheel = AutoMovieArchetypeStageCarriage.wheel({
    radius: 0.6,
    boreRadius: 0.04,
    width: 0.09,
    spokeRadius: 0.018,
    spokes: 12,
    kg: 40,
    colors: { iron: "#22252a", wood: "#6a4c2f" },
  });
  assert.ok(wheel.groups !== undefined && wheel.groups.length === 1);
  assert.equal(wheel.groups[0]?.count.value, 12);
  assert.equal(wheel.groups[0]?.count.least, 3);
  const tire = wheel.uses.tire?.part;
  assert.ok(tire !== undefined && tire.type === "leaf" && tire.element.color === "#22252a");
  assert.equal(tire.element.material, "iron");
});
