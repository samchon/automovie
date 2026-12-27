import type { AutoMovieVector3Tuple, IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { drawHumanArms } from "../profile-loft/limb/drawHumanArms";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { prepareHumanSkinSurface } from "./prepareHumanSkinSurface";
import { readHumanSkinJoints } from "./readHumanSkinJoints";

test("a preparation without a needed bind station is refused", (): void => {
  const input: IAutoMovieModelProducts.ISkinPreparation = createRegisteredHumanSurvey();
  const kinds = (result: ReturnType<typeof prepareHumanSkinSurface>): unknown[] =>
    result.success ? [] : result.errors.map(({ kind, segments, value }) => [kind, segments, value]);

  const { bind, ...loose } = input;
  assert.ok(bind);
  for (const none of [loose, { ...loose, bind: [] }])
    assert.deepEqual(kinds(prepareHumanSkinSurface(none)), [["unsupported", ["human", "observations"], null]]);
  const [first] = bind;
  assert.deepEqual(kinds(prepareHumanSkinSurface({ ...loose, bind: bind.slice(1) })), [["reference", ["bind"], first!.id]]);
});

test("surface preparation takes both shoulders from the native bind at the declared accuracy", (): void => {
  const input = createRegisteredHumanSurvey(HUMAN_TEST_PEOPLE.unequalWoman);
  const native = readHumanSkinJoints(input.bind!, "human.skin");
  assert.ok(native.success);
  const drawings: Parameters<typeof drawHumanArms>[0][] = [];
  const result = prepareHumanSkinSurface(input, undefined, (request) => {
    drawings.push(request);
    return drawHumanArms(request);
  });
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  assert.equal(drawings.length, 1);
  const drawing = drawings[0]!;
  assert.ok(drawing.ridge?.depths?.length);
  assert.deepEqual(drawing.hands[0]!.own.leftUpperArm, native.value.leftUpperArm);
  assert.deepEqual(drawing.hands[0]!.own.leftHand, native.value.leftHand);
  assert.equal(drawing.hands.length, 2);
  for (const [left, right] of [["leftUpperArm", "rightUpperArm"], ["leftHand", "rightHand"]] as const) {
    const [x, y, z]: AutoMovieVector3Tuple = native.value[right]!;
    assert.deepEqual(drawing.hands[1]!.own[left], [0 - x, y, z]);
  }
  assert.deepEqual(result.value.bind, input.bind);
  assert.equal(result.value.options.accuracy, input.construction.accuracy);
  assert.equal(result.value.options.revision, input.identity);
  assert.ok(result.value.options.diagnostics);
  assert.ok(result.value.mesh.indices.length > 0);
});
