import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bareHumanParameters } from "../../executable/capture/bareHumanParameters";
import { longestHumanShapeEdge } from "../../executable/capture/longestHumanShapeEdge";
import { HUMAN_CAST } from "../../executable/capture/people/HUMAN_CAST";
import { HUMAN_MOUTH_LINING_OWNERS } from "../skin-rig/HUMAN_MOUTH_LINING_OWNERS";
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
