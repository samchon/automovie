import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieHumanInput } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bareHumanParameters } from "../../executable/capture/bareHumanParameters";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { humanParameterRig } from "./humanParameterRig";
import { placeHumanRig } from "./placeHumanRig";

const person: IAutoMovieHumanInput = {
  type: "human", id: "assembled", parameters: bareHumanParameters(HUMAN_TEST_PEOPLE.averageMan.params),
};

function session() {
  const executed: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe(event) {
      if (event.type === "execute") executed.push(event.name);
    },
  });
  const calls = (name: string) => executed.filter((entry) => entry === name).length;
  return { compiler, calls };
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

test("draw skin, neutral appearance and scene share the same assembled rig and weights", () => {
  const { compiler, calls } = session();
  try {
    const input = { type: "skin", id: "bound", human: person, detail: "draw" } as const;
    const skin = compiler.model.product(input, { type: "skin" });
    if (!skin.success) assert.fail(JSON.stringify(skin.errors));
    assert.equal(calls("model.assembly"), 1);
    assert.ok(skin.value.model.rig);
    const body = skin.value.model.parts.find(({ id }) => id === "body");
    assert.ok(body?.geometry.type === "mesh" && body.geometry.mesh.skin);
    assert.deepEqual(body.geometry.mesh.positions, skin.value.bodyMesh.positions);
    assert.deepEqual(body.geometry.mesh.skin.weights, skin.value.bodyMesh.skin!.weights);
    const scene = compiler.model.product(input, { type: "scene" });
    const appearance = compiler.model.product(input, { type: "appearance" });
    assert.deepEqual(scene.value, skin.value.model);
    assert.deepEqual(appearance.value?.model, skin.value.model);
    assert.equal(calls("human.skinSurface"), 1);
    assert.equal(calls("human.boundSkin"), 1);
    assert.equal(calls("human.drawSkin"), 1);
    assert.equal(calls("model.assembly"), 1);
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
