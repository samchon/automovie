import assert from "node:assert/strict";
import { test } from "vitest";

import { UNSTATED_LOOK } from "../physical-material/UNSTATED_LOOK";
import { materialSound } from "../physical-material/materialSound";
import { environmentMaterial } from "./environmentMaterial";

test("a finish in a material that no record states is drawn with the neutral look", () => {
  const drawn = environmentMaterial("wall", { color: "#ffffff", material: "tuff" });
  assert.equal(drawn.roughness, UNSTATED_LOOK.roughness);
  assert.equal(drawn.metallic, 0);
  assert.deepEqual([drawn.baseColor.r, drawn.baseColor.g, drawn.baseColor.b], [1, 1, 1]);
  assert.equal(materialSound("tuff"), undefined);
});
