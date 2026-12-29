import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart as A } from "../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeSkin as Skin } from "./AutoMovieArchetypeSkin";

test("a drawn skin follows both boards and offers no contact", () => {
  const shape = Skin.declare({
    outcome: "drawn",
    web: {
      lines: ["front", "back"].map((board) => [
        { at: A.ref(board, "left") }, { at: A.ref(board, "right") },
      ]),
    },
  });
  assert.equal(shape.contact, "none");
  assert.ok(!("leaf" in shape));
  assert.deepEqual(shape.web.lines.map((line) => line.map((point) => point.at.use)),
    [["front", "front"], ["back", "back"]]);
});

test("a held sheet only stretches along yarns with stated stiffness", () => {
  const input = {
    leaf: {
      element: {
        shape: { type: "box", width: 0.1, height: 0.2, depth: 0.001 },
        material: "cloth", weight: { type: "measured", kg: 0.01 },
      },
      ports: { held: { accepts: "base", frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] } } },
    },
    along: "y", source: "Test specimen",
  } as const;
  for (const mode of [
    { outcome: "hanging", fabric: { bending: 0.001 } },
    { outcome: "stretched", fabric: { bending: 0.001, warp: 10, weft: 20 } },
  ] as const) {
    const result = Skin.declare({ ...input, ...mode });
    assert.equal(result.contact, "sheet");
    assert.deepEqual(result.leaf.yields, { type: "sheet", along: "y", source: input.source, fabric: mode.fabric });
  }
});
