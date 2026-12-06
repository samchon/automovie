import type { IAutoMovieMeshMorphTarget, IAutoMovieViolationAppendSink } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateMeshTargets } from "./validateMeshTargets";

function check(targets: object[], vertexCount: number = 1): unknown[][] {
  const items: unknown[][] = [];
  const out = { push: (kind: unknown, path: unknown, _: unknown, value: unknown): void => void items.push([kind, path, value]) };
  validateMeshTargets(targets as IAutoMovieMeshMorphTarget[], vertexCount, "$t", new Set(["jaw"]), out as unknown as IAutoMovieViolationAppendSink);
  return items;
}

const target = (over: object): object => ({ name: "smile", positions: [0, 0, 0], normals: null, ...over });
const driver = (bone: string, sources: number[]): object => ({
  bone,
  curve: { points: sources.map((source) => ({ source, weight: 0 })) },
});

describe("validateMeshTargets", (): void => {
  test("an undriven target with one delta per vertex is valid", (): void => {
    assert.deepEqual(check([target({}), target({ name: "frown", normals: [0, 0, 0] })]), []);
  });

  test("reports a repeated name and delta buffers of the wrong length", (): void => {
    assert.deepEqual(check([target({}), target({ positions: [0, 0], normals: [0, 0, 0, 0, 0, 0] })]), [
      ["type", "$t[1].name", "smile"],
      ["type", "$t[1].positions", 2],
      ["type", "$t[1].positions", 2],
      ["type", "$t[1].normals", 6],
    ]);
  });

  test("a driven target is valid on a model bone with increasing sources", (): void => {
    assert.deepEqual(check([target({ driver: driver("jaw", [0, 1]) })]), []);
  });

  test("a driven target may not take an expression or ARKit name, in any case", (): void => {
    assert.deepEqual(check([target({ name: "HAPPY", driver: driver("jaw", [0]) }), target({ name: "eyeblinkleft", driver: driver("jaw", [0]) })]).map((item) => item[2]), ["HAPPY", "eyeblinkleft"]);
  });

  test("a driver needs a model bone, a point, and strictly increasing sources", (): void => {
    assert.deepEqual(check([target({ driver: driver("tail", []) }), target({ name: "b", driver: driver("jaw", [0, 1, 1, 0.5]) })]), [
      ["type", "$t[0].driver.bone", "tail"],
      ["type", "$t[0].driver.curve.points", []],
      ["range", "$t[1].driver.curve.points[2].source", 1],
      ["range", "$t[1].driver.curve.points[3].source", 0.5],
    ]);
  });
});
