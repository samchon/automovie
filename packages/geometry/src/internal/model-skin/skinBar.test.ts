import { vclose } from "@automovie/config";
import type { IAutoMovieModelShapeStrut } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { linearForms } from "../model-form/linearForms";
import { identity } from "../rigid-transforms/transform/identity";
import { skinBar } from "./skinBar";

test("uses the physical strut span for skinning without reading the overlap plane again", () => {
  let reads = 0;
  const shape: IAutoMovieModelShapeStrut = {
    type: "strut",
    from: { part: null, offset: { x: 1, y: 2 } },
    to: { part: null, offset: { x: 4, y: 6 } },
    wall: {
      from: { outer: 0.2, inner: 0.15 }, to: { outer: 0.1, inner: 0.05 },
      overlap: {
        get normal() { ++reads; return { x: 0, y: 1, z: 0 }; },
        depth: 0.05,
      },
    },
  };
  const forms = linearForms(shape);
  assert.equal(reads, 1);
  const [a, b] = skinBar({
    element: { id: "post", shape },
    frame: { ...identity(), translation: { x: 0, y: 0, z: -3 } },
    forms,
  });
  assert.ok(vclose(a, { x: 0.88, y: 1.84, z: -3 }, 1e-12));
  assert.ok(vclose(b, { x: 4, y: 6, z: -3 }, 1e-12));
  assert.equal(reads, 1);
});
