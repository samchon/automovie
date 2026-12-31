import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeGroomingBrush } from "./AutoMovieArchetypeGroomingBrush";

test("GroomingBrush declares a leaf with its public sites and preserves symbolic, faulty and mirrored uses", () => {
  const leaf = AutoMovieArchetypeGroomingBrush.part();
  assert.equal(leaf.type, "leaf");
  for (const port of ["base", "top"] as const) assert.ok(leaf.ports?.[port], port);
  for (const site of ["grip", "face"] as const) assert.ok(leaf.sites?.[site], site);
  const symbolic = AutoMovieArchetypeGroomingBrush.part({ length: { dimension: "length" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"length"'));
  const faulty = AutoMovieArchetypeGroomingBrush.part({ length: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  assert.equal(AutoMovieArchetypePart.use(leaf, { mirror: "x" }).mirror, "x");
});
