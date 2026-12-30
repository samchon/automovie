import type { IAutoMovieCompilerMotion, IAutoMovieFluidDomain } from "@automovie/interface";
import { AutoMovieKinematicsMotion } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { installMotion } from "../placed-continuity/installMotion";
import { statelessMotion } from "../session/statelessMotion";
import { filmEffectRecipe } from "../test/engine/filmEffectRecipe";
import { filmEffectZone } from "../test/engine/filmEffectZone";
import { sprayRecipe } from "../test/engine/sprayRecipe";
import { presentation } from "./presentation";

test("effect bindings preserve cue findings and prepared readers across a recipe edit and undo", () => {
  const direct = statelessMotion();
  const bind = installMotion();
  assert.equal(direct.physics, presentation);
  assert.equal(bind().physics, presentation);
  assert.equal(bind(), bind());
  const cue = { id: "start", zone: "yard", start: 0, end: 2, intensity: { from: 1, to: 1 } };
  let tables = 0;
  let snapshots = 0;
  function prepare(family: IAutoMovieCompilerMotion, recipe: ReturnType<typeof sprayRecipe>) {
    const compiled = family.physics.effects({
      type: "shot", shot: "scene", fixedStepSeconds: 0.125,
      get recipes() { ++tables; return [recipe]; },
      zones: [filmEffectZone(cue.zone, recipe.id)],
      cues: [cue, { ...cue, id: "missing", zone: "unknown" }, cue],
    });
    assert.ok(!compiled.success);
    assert.deepEqual(compiled.errors.map(({ segments }) => segments), [["cues", 1, "zone"], ["cues", 2, "id"]]);
    assert.equal(compiled.value.length, 1);
    const stream = compiled.value[0]!;
    const result = family.physics.effect({
      ...stream,
      get recipe() { ++snapshots; return stream.recipe; },
    });
    assert.ok(result.success);
    return { stream, reader: result.value, errors: compiled.errors };
  }
  assert.deepEqual([tables, snapshots], [0, 0]);
  const first = prepare(direct, sprayRecipe());
  assert.deepEqual([tables, snapshots], [1, 1]);
  const requests = [0.5, 2, 0, 0.5].map((time) => ({ time }));
  const before = first.reader.batch(requests);
  assert.deepEqual(before.map(({ value }) => value?.active), [true, false, true, true]);
  assert.equal(before[0]!.value?.particles.length, 1);
  first.stream.recipe.emission.burst = 0;
  const other = prepare(bind(), filmEffectRecipe());
  assert.notEqual(other.reader, first.reader);
  assert.ok(other.reader.capacity > first.reader.capacity);
  assert.notDeepEqual(other.reader.batch(requests), before);
  const restored = prepare(bind(), sprayRecipe());
  assert.deepEqual(restored.errors, first.errors);
  assert.deepEqual(restored.reader.batch(requests), before);
  assert.deepEqual(first.reader.batch(requests), before);
  assert.deepEqual(first.reader.read(requests[0]!), before[0]);
  assert.deepEqual([tables, snapshots], [3, 3]);
  const mended = direct.physics.effect({ ...restored.stream, fixedStepDuration: 0 });
  assert.ok(!mended.success && mended.value);
  assert.deepEqual(mended.errors.map(({ segments }) => segments), [["fixedStepDuration"]]);
  assert.ok(mended.value.read({ time: 0.5 }).success);
  assert.deepEqual(restored.reader.batch(requests), before);
});

test("motion bindings keep inspections and fluid readers isolated across requests", (): void => {
  const firstCheck = (): never => assert.fail("Binding must not read the first placement.");
  const otherCheck = (): never => assert.fail("Binding must not read the other placement.");
  const bind: () => IAutoMovieCompilerMotion = AutoMovieKinematicsMotion.install(presentation, firstCheck);
  const first: IAutoMovieCompilerMotion = bind();
  const other: IAutoMovieCompilerMotion = AutoMovieKinematicsMotion.install(presentation, otherCheck)();
  assert.equal(Reflect.set(first.audit.inspection, "continuity", otherCheck), false);
  assert.equal(bind().audit.inspection.continuity, firstCheck);
  assert.equal(other.audit.inspection.continuity, otherCheck);
  assert.equal(Reflect.set(first.physics, "fluid", undefined), false);
  assert.equal(Reflect.set(first.audit, "inspection", undefined), false);
  assert.equal(Reflect.set(first, "physics", undefined), false);
  assert.equal(bind().audit.inspection.classify("displayed", 0.1, 0, 0.2), "permitted");
  assert.equal(other.audit.inspection.classify("proxy", 0.1, 0, 0.2), "proxy");
  function prepare(
    family: IAutoMovieCompilerMotion,
    count: number,
    alongX: boolean,
  ): NonNullable<ReturnType<IAutoMovieCompilerMotion["physics"]["fluid"]>["value"]> {
    const domain: IAutoMovieFluidDomain = {
      version: 1, id: "channel", units: "meter",
      grid: {
        columns: alongX ? count : 1, rows: alongX ? 1 : count,
        cellX: 1, cellZ: 2, origin: { x: 3, y: 0, z: -2 },
      },
      solver: { fixedStepDuration: 0.125, gravity: 10, drag: 0, dryDepth: 0, referenceDepth: 1, maxSteps: count },
      boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
      bed: Array<number>(count).fill(0), depth: Array<number>(count).fill(1), solid: Array<boolean>(count).fill(false),
      sources: [], drains: [], emitters: [],
    };
    const result = family.physics.fluid({
      feature: {
        id: "water", environment: "site", space: "ground", domain: domain.id,
        mode: "simulated", boundaries: [], material: null,
      },
      domain,
    });
    assert.ok(result.success);
    return result.value;
  }
  const narrow = prepare(first, 2, true);
  const long = prepare(other, 5, false);
  for (const reader of [narrow, long, narrow]) {
    const samples = reader.batch([{ time: 0.5 }, { time: 0 }, { time: 0.5 }]);
    assert.deepEqual(samples.map(({ value }) => value?.state.step), reader === narrow ? [2, 0, 2] : [4, 0, 4]);
    assert.deepEqual(samples.map((sample) => sample.warnings?.map(({ kind }) => kind) ?? []),
      reader === narrow ? [["uncalculated"], [], ["uncalculated"]] : [[], [], []]);
  }
});
