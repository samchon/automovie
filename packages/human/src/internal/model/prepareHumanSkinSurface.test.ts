import { AutoMovieCompiler } from "@automovie/compiler";
import type { AutoMovieVector3Tuple, IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bareHumanParameters } from "../../executable/capture/bareHumanParameters";
import { longestHumanShapeEdge } from "../../executable/capture/longestHumanShapeEdge";
import { HUMAN_CAST } from "../../executable/capture/people/HUMAN_CAST";
import { drawHumanArms } from "../profile-loft/limb/drawHumanArms";
import { HUMAN_MOUTH_LINING_OWNERS } from "../skin-rig/HUMAN_MOUTH_LINING_OWNERS";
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

test.each(["caio", "imani"])("the complete %s assembly keeps both sides of the mouth above the neck", (id): void => {
  // Omitting the limbs changes the contour grid and can hide a misplaced corner.
  const parameters = bareHumanParameters(HUMAN_CAST[id]!.parameters);
  const compiler = new AutoMovieCompiler();
  try {
    const input = compiler.model.product({
      type: "skin", id, detail: "contact", human: { type: "human", id, parameters },
    }, { type: "skinPreparation" });
    assert.ok(input.value, input.success ? "" : JSON.stringify(input.errors));
    const joints = readHumanSkinJoints(input.value.bind!, "human.skin");
    assert.ok(joints.success);
    const surface = prepareHumanSkinSurface(input.value);
    assert.ok(surface.success, surface.success ? "" : JSON.stringify(surface.errors));
    const { positions, indices, owners, coordinates } = surface.value.mesh;
    const neck = joints.value.neck![1] / 1000;
    const sides = new Set<number>();
    for (let v = 0; v < positions.length / 3; ++v) {
      if (!HUMAN_MOUTH_LINING_OWNERS.has(owners[coordinates[3 * v]!]!)) continue;
      assert.ok(positions[3 * v + 1]! > neck, `lining vertex ${v} at ${positions[3 * v + 1]} m`);
      sides.add(Math.sign(positions[3 * v + 2]!));
    }
    assert.ok(sides.has(-1) && sides.has(1));
    // Registration can change an owner, so also test the geometry independently.
    const edge = longestHumanShapeEdge(positions, indices);
    assert.ok(edge && edge.length < neck - joints.value.chest![1] / 1000, JSON.stringify(edge));
  } finally {
    compiler.close();
  }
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
