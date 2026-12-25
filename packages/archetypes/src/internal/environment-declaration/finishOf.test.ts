import assert from "node:assert/strict";
import { test } from "vitest";

import { finishOf } from "./finishOf";

test("a face of a color alone is dull and no metal", (): void => {
  assert.deepEqual(finishOf("#808080"), { color: "#808080", metallic: 0, roughness: 1 });
});

test("what an author states stands, and the rest stays dull", (): void => {
  assert.deepEqual(finishOf("#808080", { roughness: 0.4 }), {
    color: "#808080", metallic: 0, roughness: 0.4,
  });
});

test("a stated material keeps its own look", (): void => {
  assert.deepEqual(finishOf("#808080", { material: "steel" }), {
    color: "#808080", material: "steel",
  });
  assert.deepEqual(finishOf("#808080", { material: "steel", roughness: 0.2 }), {
    color: "#808080", material: "steel", roughness: 0.2,
  });
});
