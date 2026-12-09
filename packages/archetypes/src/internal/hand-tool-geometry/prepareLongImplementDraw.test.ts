import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieEngineVector3 } from "@automovie/engine";

import { prepareLongImplementDraw } from "./prepareLongImplementDraw";

test("hands back a builder carrying the scene id, the kind's name and a wooden knock", (): void => {
  const { builder } = prepareLongImplementDraw("broom", { id: "yard/broom" }, 1);
  builder.box("part", AutoMovieEngineVector3.create(0.1, 0.1, 0.1), AutoMovieEngineVector3.create(0, 0, 0));
  const model = builder.build(1);
  assert.equal(model.id, "yard/broom");
  assert.equal(model.name, "broom");
  assert.equal(model.acoustic, "wood");
  assert.equal(model.physicalMaterial, "composite");
});
