import type { IAutoMovieSolidMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidMeshRefuse } from "./solidMeshRefuse";

const face = (onFailure?: (detail: string) => void): IAutoMovieSolidMesh.IFace => ({
  surface: { name: "skin", orientation: 1, jet: (): never => { throw new Error("unused"); } },
  stations: [0, 1],
  phases: [0, 1],
  loops: [],
  ...(onFailure === undefined ? {} : { onFailure }),
});

describe("solidMeshRefuse", () => {
  test("reports the detail through onFailure and plans nothing", () => {
    const seen: string[] = [];
    assert.deepEqual(solidMeshRefuse(face((detail: string): void => void seen.push(detail)), "no seam"), []);
    assert.deepEqual(seen, ["no seam"]);
  });

  test("throws the detail under the surface name without onFailure", () => {
    assert.throws(() => solidMeshRefuse(face(), "no seam"), { message: "skin: no seam" });
  });
});
