import type { IAutoMovieBuiltBoundary } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IDrawable } from "./IDrawable";
import { boundaryDrawable } from "./boundaryDrawable";

void test("draws a face-only boundary's closed slab under its first space", (): void => {
  const boundary = {
    id: "parapet",
    kind: "parapet",
    spaces: ["deck", "roof"],
    elements: [],
    face: {
      origin: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      outline: [
        { x: 0, y: 0 },
        { x: 2, y: 0 },
        { x: 2, y: 1 },
        { x: 0, y: 1 },
      ],
      thickness: 0.2,
    },
  } as unknown as IAutoMovieBuiltBoundary;
  const drawable: IDrawable = boundaryDrawable(boundary);
  assert.deepEqual([drawable.id, drawable.kind, drawable.space], ["parapet", "parapet", "deck"]);
  assert.equal(drawable.triangles.length, 12);
});
