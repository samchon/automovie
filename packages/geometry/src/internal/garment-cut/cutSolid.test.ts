import type { IAutoMovieGarmentSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { cutAmount } from "./cutAmount";
import { cutSolid } from "./cutSolid";

test("sizes both rings before weighing and placing a plate at a named offset", () => {
  const values = new Map([["right", 4], ["top", 3], ["inset", 1], ["lap", 5]]);
  const solid: IAutoMovieGarmentSolid = {
    id: "plate", site: "mark", density: 2, offset: { x: "lap", y: -2, z: "inset" },
    shape: {
      type: "extrusion", depth: 0.5,
      outer: [{ x: 0, y: 0 }, { x: "right", y: 0 }, { x: "right", y: "top" }, { x: 0, y: "top" }],
      holes: [[{ x: "inset", y: 1 }, { x: 1, y: 2 }, { x: 3, y: 2 }, { x: 3, y: 1 }]],
    },
  };
  const build = () => cutSolid(solid, (error) => assert.fail(error.reason), (amount) => cutAmount(values, amount));
  const original = build();
  assert.ok(Math.abs(original.mass - 10) < 1e-12);
  assert.deepEqual(original.line, [{ x: 5.25, y: -0.5, z: 1 }, { x: 8.75, y: -0.5, z: 1 }]);
  values.set("right", 5);
  assert.ok(Math.abs(build().mass - 13) < 1e-12);
  values.set("right", 4);
  assert.deepEqual(build(), original);
  values.delete("inset");
  assert.throws(build, /Missing figure inset/);
});
