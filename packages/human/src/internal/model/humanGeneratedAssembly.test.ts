import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieHumanInput } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { humanParameterRig } from "./humanParameterRig";
import { placeHumanRig } from "./placeHumanRig";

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
  } finally {
    compiler.close();
  }
});
