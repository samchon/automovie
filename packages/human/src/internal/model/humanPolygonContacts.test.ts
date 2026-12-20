import assert from "node:assert/strict";
import { test } from "vitest";

import { humanPolygonContacts } from "./humanPolygonContacts";

const input: humanPolygonContacts.IInput = {
  partIds: ["foot", "midfoot", "toe", "leg", "hand", "loose"],
  segments: [
    { bone: "foot", shapes: ["midfoot.0", "midfoot.1"] },
    { bone: "toes", shapes: ["toe.0"] },
    { bone: "leg", shapes: ["capsule"] },
    { bone: "hand", shapes: ["palm"] },
  ],
  pairs: [["foot", "toes"], ["leg", "foot"], ["hand", "toes"], ["toes", "foot"]],
};

test("contact exclusions cover each carried pair once and leave unowned meshes eligible", () => {
  const result = humanPolygonContacts(input);
  assert.ok(result.success);
  assert.ok(result.value.give > 0);
  assert.deepEqual(result.value.exclusions, [
    ["foot", "midfoot"], ["foot", "toe"], ["foot", "leg"],
    ["midfoot", "toe"], ["midfoot", "leg"], ["toe", "hand"],
  ]);
});

test("a second carrier or repeated emitted id makes the contact binding ambiguous", () => {
  const result = humanPolygonContacts({
    ...input, partIds: [...input.partIds, "leg"],
    segments: [...input.segments, { bone: "other", shapes: ["midfoot.2"] }],
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ segments }) => segments), [
    ["segments", 4, "shapes", 0, "id"], ["partIds", 6],
  ]);
});
