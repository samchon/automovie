import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanToothPlacement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_TEST_FACES } from "../../test/skin-rig/HUMAN_TEST_FACES";
import { humanMouthAccuracy } from "../mouth/humanMouthAccuracy";
import { meshHumanCrowns } from "./meshHumanCrowns";
import { sketchHumanTooth } from "./sketchHumanTooth";

const ACCURACY: number = humanMouthAccuracy(1e-4);
const TEETH: readonly IAutoMovieHumanToothPlacement[] = HUMAN_TEST_FACES.middle.mouth.teeth;

describe("one mesh for all crowns of a kind", (): void => {
  const meshOf: ReturnType<typeof meshHumanCrowns> = meshHumanCrowns(TEETH, ACCURACY);

  test("has the same faces on every tooth of the kind", (): void => {
    const faces: Map<string, Set<Uint32Array>> = new Map();
    for (const tooth of TEETH)
      faces.set(tooth.crown.kind, (faces.get(tooth.crown.kind) ?? new Set<Uint32Array>()).add(meshOf(tooth).indices));
    assert.deepEqual([...faces.values()].map(({ size }) => size), [...faces.keys()].map(() => 1));
  });

  test.each(TEETH.filter(({ crown }) => crown.kind === "incisor" || crown.kind === "canine").map((tooth) => [tooth.name, tooth] as const))(
    "lies on the crown of %s as its own loft states it", (_, tooth): void => {
      const sketch: AutoMovieGeometryLoftAssembly.INode = sketchHumanTooth(tooth, ACCURACY);
      assert.ok(sketch.type === "part");
      const distance: (point: AutoMovieVector3Tuple) => number = AutoMovieGeometryLoftAssembly.prepareDistance(sketch.sketch);
      const { positions } = meshOf(tooth);
      const off: number[] = Array.from({ length: positions.length / 3 }, (_one, i) =>
        Math.abs(distance([positions[3 * i]!, positions[3 * i + 1]!, positions[3 * i + 2]!])));
      // One accuracy for the mesh that is stretched and one for the lines between the rows of the loft it is read against.
      assert.ok(Math.max(...off) <= 2 * ACCURACY, `${Math.max(...off)} mm off for ${2 * ACCURACY}`);
    },
  );
});
