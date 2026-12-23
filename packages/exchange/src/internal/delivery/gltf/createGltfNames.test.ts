import assert from "node:assert/strict";
import { test } from "vitest";

import { createGltfNames } from "./createGltfNames";

test("createGltfNames numbers a repeated name within its table and steps over a used one", (): void => {
  const name: ReturnType<typeof createGltfNames> = createGltfNames("source");
  assert.deepEqual(
    [name("node", "boom"), name("node", "boom #2"), name("node", "boom"), name("node", "boom"), name("mesh", "boom"), name("node", "갈고리")],
    ["boom", "boom #2", "boom #3", "boom #4", "boom", "갈고리"],
  );
  assert.equal(createGltfNames("none")("node", "boom"), undefined);
});
