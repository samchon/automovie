import assert from "node:assert/strict";
import { test } from "vitest";

import type { IEnvironmentInput } from "./IEnvironmentInput";
import { environmentLooks } from "./environmentLooks";

const outline = { type: "rectangle", x: 0, z: 0, width: 1, depth: 1 } as const;
const warn = (entries: IEnvironmentInput["source"]["entries"]) => environmentLooks({ type: "environment", id: "yard", entries });

test("finishes without a roughness share a warning for each material", () => {
  const warnings = warn([
    { type: "place", id: "kerb", content: { type: "mass", height: 1, outline, finish: { color: "#ffffff", material: "stone" } } },
    { type: "place", id: "plinth", content: { type: "mass", height: 1, outline, finish: { color: "#ffffff", material: "stone" } } },
    { type: "place", id: "land", content: { type: "terrain", width: 9, depth: 9, tolerance: 0.01, relief: { type: "plane" },
      finish: { color: "#889900", roughness: 0.9 },
      regions: [{ id: "green", outline, finish: { color: "#008800" } }] } },
  ]);
  assert.deepEqual(warnings.map(({ severity, segments, value }) => [severity, segments, value]), [
    ["warning", ["entries", "kerb", "content", "finish", "roughness"], "stone"],
    ["warning", ["entries", "land", "content", "regions", "green", "finish", "roughness"], null],
  ]);
  assert.match(warnings[0]!.reason, /^No roughness is stated by the material stone or by kerb\/finish, plinth\/finish\./);
});

test("a finish whose material states its roughness is no matter of warning", () => {
  const material = { id: "slate", appearance: { roughness: 0.6, source: "test" } };
  assert.deepEqual(warn([
    { type: "place", id: "kerb", content: { type: "mass", height: 1, outline, finish: { color: "#ffffff", material } } },
  ]), []);
});
