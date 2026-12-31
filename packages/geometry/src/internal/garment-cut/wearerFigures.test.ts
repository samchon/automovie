import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { collectSectionNames } from "./collectSectionNames";
import { evaluateFigures } from "./evaluateFigures";

const garment = { name: "taper", pieces: [], seams: [], density: null };

test("a symbolic dart follows the measured joint triangle at different proportions", () => {
  const figures: IAutoMovieGarmentDeclaration["figures"] = [
    { id: "length", value: { type: "wearerDistance", from: "base", to: "tip" } },
    { id: "incline", value: { type: "wearerAngle", from: "base", to: "tip", run: "x", rise: "y" } },
    { id: "drop", value: { type: "product", values: ["length", { type: "sin", degrees: "incline" }] } },
    { id: "run", value: { type: "product", values: ["length", { type: "cos", degrees: "incline" }] } },
    { id: "height", value: { type: "difference", left: { type: "wearerJoint", joint: "tip", axis: "y" },
      right: { type: "wearerJoint", joint: "base", axis: "y" } } },
    { id: "root", value: { type: "sqrt", of: { type: "power", left: "length", right: 2 } } },
  ];
  for (const [x, y, angle] of [[3, 4, 53.13010235415598], [12, -5, -22.61986494804043]] as const) {
    const result = evaluateFigures({ garment: { ...garment, figures }, sections: {},
      joints: { base: { x: 1, y: 2, z: 0 }, tip: { x: 1 + x, y: 2 + y, z: 0 } } });
    assert.ok(result.success);
    const length = Math.sqrt(x * x + y * y);
    assert.equal(result.value.get("length"), length);
    assert.equal(result.value.get("height"), y);
    assert.equal(result.value.get("root"), length);
    for (const [name, expected] of [["incline", angle], ["drop", y], ["run", x]] as const)
      assert.ok(Math.abs(result.value.get(name)! - expected) <= 8 * Number.EPSILON * Math.abs(expected));
  }
});

test("nested missing landmarks retain each occurrence and both endpoint paths", () => {
  const distance = { type: "wearerDistance", from: "absent", to: "constructor" } as const;
  const figures: IAutoMovieGarmentDeclaration["figures"] = [
    { id: "total", value: { type: "difference", left: distance, right: { type: "sqrt", of: distance } } },
    { id: "angle", value: { type: "wearerAngle", from: "origin", to: "origin", run: "x", rise: "y" } },
    { id: "missing", value: { type: "wearerJoint", joint: "tail", axis: "x" } },
    { id: "bad", value: { type: "acos", of: 2 } },
    { id: "available", value: { type: "cbrt", of: 8 } },
  ];
  const joints = new Set<string>();
  assert.equal(collectSectionNames(figures, joints).size, 0);
  assert.deepEqual([...joints], ["absent", "constructor", "origin", "tail"]);
  const result = evaluateFigures({ garment: { ...garment, figures }, sections: {},
    joints: { origin: { x: 0, y: 0, z: 0 } } });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ segments }) => segments), [
    ["figures", 0, "value", "left", "from"], ["figures", 0, "value", "left", "to"],
    ["figures", 0, "value", "right", "of", "from"], ["figures", 0, "value", "right", "of", "to"],
    ["figures", 1, "value"], ["figures", 2, "value", "joint"], ["figures", 3, "value", "of"],
  ]);
  assert.equal(result.value.get("available"), 2);
});
