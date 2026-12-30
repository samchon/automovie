import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieHumanInput } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bareHumanParameters } from "../../executable/capture/bareHumanParameters";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { createHumanConstructionLedger } from "../test/stage-accounting/createHumanConstructionLedger";
import { humanParameterRig } from "./humanParameterRig";
import { placeHumanRig } from "./placeHumanRig";

const person: IAutoMovieHumanInput = {
  type: "human", id: "assembled", parameters: bareHumanParameters(HUMAN_TEST_PEOPLE.averageMan.params),
};

function session() {
  const executed: string[] = [];
  const ledger = createHumanConstructionLedger("registered", "cold");
  const compiler = new AutoMovieCompiler({
    observe(event, onComplete) {
      ledger.observeCompiler(event, onComplete);
      if (event.type === "reuse") executed.push("reuse:" + event.name);
      if (event.type === "execute" || event.type === "service") executed.push(event.name);
    },
  });
  const calls = (name: string) => executed.filter((entry) => entry === name).length;
  return { compiler, calls, ledger };
}

test("polygon products and publication share one model assembly per drawing", () => {
  const { compiler, calls } = session();
  try {
    const modules = compiler.model.product(person, { type: "polygonModules" });
    assert.ok(modules.success);
    assert.equal(calls("model.assembly"), 0);
    const polygon = compiler.model.product(person, { type: "polygon" });
    if (!polygon.success) assert.fail(JSON.stringify(polygon.errors));
    assert.equal(calls("model.assembly"), 1);
    assert.deepEqual(polygon.value.parts.map(({ id, attachedBone }) => [id, attachedBone]),
      modules.value.map(({ bone, carrier }) => [bone, carrier]));
    assert.ok(polygon.value.rig);
    assert.deepEqual(compiler.model.product(person, { type: "scene" }), polygon);
    const published = compiler.model.compile(person);
    assert.ok(published.value);
    assert.equal(calls("model.assembly"), 1);
    assert.equal(calls("human.polygonModel"), 1);
    const face = compiler.model.product(person, { type: "polygon", face: true });
    if (!face.success) assert.fail(JSON.stringify(face.errors));
    assert.ok(face.value.parts.some(({ id }) => id === "face.nose"));
    assert.equal(calls("model.assembly"), 2);
    assert.equal(calls("human.polygonModules"), 1);
    assert.deepEqual(compiler.model.product(person, { type: "scene" }), polygon);
    assert.equal(calls("model.assembly"), 2);
  } finally {
    compiler.close();
  }
});

test("bodySections rebuilds the indexed surface alone on repeat, foot edit and undo", () => {
  const { compiler, calls, ledger } = session();
  const parameters = HUMAN_TEST_PEOPLE.averageMan.params;
  const feet = parameters.extremities!.feet!;
  const edited = {
    ...parameters,
    extremities: {
      ...parameters.extremities,
      feet: { ...feet, left: { ...feet.left, footLength: feet.left!.footLength! + 2 } },
    },
  };
  try {
    const read = (shape: typeof parameters) => compiler.model.product({ ...person, parameters: shape }, { type: "bodySections" });
    let draws = 0;
    let first: ReturnType<typeof read>["value"] | undefined;
    const cuts = new Set<NonNullable<typeof first>["cut"]>();
    for (const shape of [parameters, structuredClone(parameters), edited, structuredClone(parameters)]) {
      const sections: ReturnType<typeof read> = read(shape);
      if (!sections.success) assert.fail(JSON.stringify(sections.errors));
      ++draws;
      for (const stage of ["human.anthropometry", "human.admittedParameters", "human.rigPlacement", "human.parameterRig"]) {
        assert.equal(calls(stage), draws, stage);
        assert.equal(calls("reuse:" + stage), 0, stage);
      }
      for (const stage of [
        "human.surfaceMeasures", "human.surfaceHead", "human.headLayout", "human.armSketches", "human.sketchSkin",
        "human.faceStations", "human.oralLining", "human.buildSurface",
        "human.sealLips", "human.sealedClearance", "human.registerSurface", "human.skinSurface",
      ]) assert.equal(calls(stage), draws, stage);
      for (const stage of ["human.mouthPieces", "human.trimSkin", "human.skinNormals", "human.boundSkin", "model.assembly"])
        assert.equal(calls(stage), 0, stage);
      const work = ledger.snapshot();
      assert.deepEqual(
        [work.sketchFits, work.oralLinings, work.surfaces, work.sealingPasses, work.registrations],
        [draws, draws, draws, draws, draws],
      );
      assert.deepEqual([work.oralPieces, work.trimPasses, work.finalNormals], [0, 0, 0]);
      assert.equal(ledger.calls("service", "human.skinSurface"), draws);
      assert.equal(ledger.calls("execute", "human.skinSurface"), 0);
      assert.equal(ledger.calls("reuse", "human.skinSurface"), 0);
      // A section just above the soles passes through the edited foot.
      const { cut } = sections.value;
      assert.ok(!cuts.has(cut));
      cuts.add(cut);
      const section = cut(20, false);
      assert.ok(section.outer.length > 0);
      if (!first) first = sections.value;
      else if (shape === edited) assert.notDeepEqual(section, first.cut(20, false));
      else assert.deepEqual(section, first.cut(20, false));
    }
  } finally {
    compiler.close();
  }
});

test("draw skin, neutral appearance and scene share the same assembled rig and weights", () => {
  const { compiler, calls, ledger } = session();
  try {
    const input = { type: "skin", id: "bound", human: person, detail: "draw" } as const;
    ledger.enter("skin", "host", "human.drawSkin");
    const skin = compiler.model.product(input, { type: "skin" });
    ledger.complete("skin");
    if (!skin.success) assert.fail(JSON.stringify(skin.errors));
    assert.equal(calls("model.assembly"), 1);
    assert.ok(skin.value.model.rig);
    const body = skin.value.model.parts.find(({ id }) => id === "body");
    assert.ok(body?.geometry.type === "mesh" && body.geometry.mesh.skin);
    assert.deepEqual(body.geometry.mesh.positions, skin.value.bodyMesh.positions);
    assert.deepEqual(body.geometry.mesh.skin.weights, skin.value.bodyMesh.skin!.weights);
    ledger.enter("scene", "host", "human.drawSkin");
    const scene = compiler.model.product(input, { type: "scene" });
    ledger.complete("scene");
    ledger.enter("appearance", "host", "human.drawSkin");
    const appearance = compiler.model.product(input, { type: "appearance" });
    ledger.complete("appearance");
    assert.deepEqual(scene.value, skin.value.model);
    assert.deepEqual(appearance.value?.model, skin.value.model);
    for (const stage of ["human.skinSurface", "human.armSketches", "human.headLayout", "human.boundSkin", "human.drawSkin"])
      assert.equal(calls(stage), 3, stage);
    assert.equal(calls("model.assembly"), 1);
    assert.equal(ledger.lastBoundary()?.stage, "appearance");
    assert.equal(ledger.lastBoundary()?.status, "completed");
  } catch (error) {
    const boundary = ledger.interrupt(error instanceof Error ? error.message : String(error));
    throw new Error(`Interrupted at ${JSON.stringify(boundary)}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
  } finally {
    compiler.close();
  }
});

test("one missing distal radius keeps the opposite modules and reports the original bone once", () => {
  const placed = placeHumanRig(HUMAN_TEST_PEOPLE.averageMan.params);
  assert.ok(placed.success);
  const measured = humanParameterRig(placed.value);
  assert.ok(measured.success);
  const target = "leftIndexDistal";
  const observations = measured.value.observations.map((row) => {
    if (row.joint !== target) return row;
    const { radius: _radius, ...rest } = row;
    return rest;
  });
  const input: IAutoMovieHumanInput = { type: "human", id: "partial", parameters: HUMAN_TEST_PEOPLE.averageMan.params, observations };
  const { compiler, calls } = session();
  try {
    const bands = compiler.model.product(input, { type: "polygonModules" });
    const scene = compiler.model.product(input, { type: "scene" });
    for (const result of [bands, scene]) {
      assert.ok(!result.success);
      assert.equal(result.errors.filter(({ reason }) => reason.includes(target)).length, 1,
        JSON.stringify(result.errors));
    }
    assert.ok(bands.value && scene.value);
    const bones = bands.value.map(({ bone }) => bone);
    assert.ok(bones.includes("rightIndexDistal"));
    assert.ok(!bones.includes(target));
    assert.deepEqual(scene.value.parts.map(({ id }) => id), bones);
    assert.equal(calls("human.polygonBind"), 1);
    assert.equal(calls("human.rings"), 1);
    assert.equal(calls("human.polygonModules"), 1);
    assert.equal(calls("human.segmentGeometry"), 0);
    assert.equal(calls("model.assembly"), 1);
  } finally {
    compiler.close();
  }
});
