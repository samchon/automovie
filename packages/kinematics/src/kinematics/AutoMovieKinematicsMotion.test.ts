import type {
  IAutoMovieCompilerMotion,
  IAutoMovieFluidDomain,
  IAutoMoviePlacedContinuity,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMotion } from "../index";
import { viewPieces } from "../internal/motion-measuring/viewPieces";
import { placeFixed } from "../internal/surface-rolling/placeFixed";
import { drawWheel } from "../internal/test/drawWheel";
import { filmEffectRecipe } from "../internal/test/engine/filmEffectRecipe";
import { filmEffectZone } from "../internal/test/engine/filmEffectZone";
import { sprayRecipe } from "../internal/test/engine/sprayRecipe";
import { playStated } from "../internal/test/playStated";
import { TRIAL_ORIGIN } from "../internal/test/trial/TRIAL_ORIGIN";
import { createBlockRig } from "../internal/test/trial/createBlockRig";

test.each([8, 16])("%i direct or installed families share only the frozen physics operations", (count) => {
  const observed: IAutoMoviePlacedContinuity.IProps[] = [];
  const check = (input: IAutoMoviePlacedContinuity.IProps): IAutoMoviePlacedContinuity.IResult => {
    observed.push(input);
    return { success: true, value: { type: "excluded" } };
  };
  const direct = AutoMovieKinematicsMotion.create(check);
  const bind = AutoMovieKinematicsMotion.install(check);
  const installed = bind();
  assert.notEqual(direct, installed);
  assert.notEqual(direct.audit.inspection, installed.audit.inspection);
  assert.equal(direct.audit.inspection.continuity, check);
  assert.ok(Object.isFrozen(direct.physics));
  for (const name of ["fluid", "effect", "effects"] as const)
    assert.equal(Reflect.set(direct.physics, name, undefined), false);
  const maps = new Set([direct.physics]);
  for (let i = 0; i < count; ++i) {
    const other = i % 2 ? AutoMovieKinematicsMotion.create(check) : AutoMovieKinematicsMotion.install(check)();
    maps.add(other.physics);
    assert.notEqual(other.audit, direct.audit);
    assert.equal(bind(), installed);
    assert.equal(bind().audit.inspection, installed.audit.inspection);
  }
  assert.equal(maps.size, 1);
  assert.equal(observed.length, 0);

  // The binding receives placed observations. The caller owns both rigs.
  const block = createBlockRig({ id: "crate", half: { x: 1, y: 1, z: 1 }, mass: 1, sites: [] });
  const { staging, motion } = playStated({
    end: 1, statements: [], bodies: [
      { id: "slide", rig: block, place: [[0, 2], 0, 0] },
      { id: "turn", rig: drawWheel({ kind: "cylinder", radius: 0.25 }), values: { "hub.turn": [0, 90] } },
    ],
  });
  const pieces = viewPieces(staging, motion);
  const endpoint = (body: number, seconds: number): IAutoMoviePlacedContinuity.IEndpoint => {
    const placed = placeFixed(staging, pieces, { body, link: body, transform: TRIAL_ORIGIN },
      seconds, seconds === 0 ? "right" : "left");
    assert.ok(typeof placed !== "string");
    const { position: translation, rotation } = placed.at;
    return { seconds, transform: { translation, rotation, scale: { x: 1, y: 1, z: 1 } } };
  };
  for (const [body, family] of [direct, installed].entries()) {
    const request = {
      kind: "step" as const, boundary: "cut" as const, path: staging.bodies[body]!.id,
      before: endpoint(body, 0), after: endpoint(body, 1),
    };
    if (body === 0) assert.equal(request.after.transform.translation.x, 2);
    else assert.notDeepEqual(request.before.transform.rotation, request.after.transform.rotation);
    assert.deepEqual(family.audit.inspection.continuity(request), { success: true, value: { type: "excluded" } });
    assert.equal(observed[body], request);
  }
  assert.equal(observed.length, 2);
});

test("effect bindings preserve cue findings and prepared readers across a recipe edit and undo", () => {
  const check = (): never => assert.fail("Sampling must not inspect placements.");
  const direct = AutoMovieKinematicsMotion.create(check);
  const bind = AutoMovieKinematicsMotion.install(check);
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
  const bind: () => IAutoMovieCompilerMotion = AutoMovieKinematicsMotion.install(firstCheck);
  const first: IAutoMovieCompilerMotion = bind();
  const other: IAutoMovieCompilerMotion = AutoMovieKinematicsMotion.install(otherCheck)();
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
