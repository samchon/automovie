import type { IAutoMovieModelPart, IAutoMovieRigLoose } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { attachedParts } from "./attachedParts";

const part = (id: string): IAutoMovieModelPart => ({
  id, name: null, material: null, attachedBone: null, transform: null,
  geometry: { type: "mesh", mesh: { positions: [], normals: null, uvs: null, indices: [], skin: null } },
});

test("a drawn part that moves by itself, or lies on one that does, is not drawn with its link", (): void => {
  const parts = ["frame", "flag", "rope", "badge", "door"].map(part);
  const cloth = {
    type: "sheet", id: "flag", material: "silk", parts: [], carries: [{ part: "badge" }],
  } as unknown as IAutoMovieRigLoose;
  // The rope shares its name with a joint, so its loose part has another one.
  const cord = { type: "cord", id: "rope#loose", material: "hemp" } as unknown as IAutoMovieRigLoose;
  const hung: IAutoMovieRigLoose = { type: "joints", id: "door", joints: ["door"] };
  assert.deepEqual(attachedParts(parts, [cloth, cord, hung]).map(({ id }) => id), ["frame", "door"]);
  assert.deepEqual(attachedParts(parts, []), parts);
});
