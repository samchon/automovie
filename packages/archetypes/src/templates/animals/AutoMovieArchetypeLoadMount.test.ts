import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLoadMount } from "./AutoMovieArchetypeLoadMount";

test("LoadMount exposes a reusable load mount and box leaf with public ports and sites", () => {
  const mount = AutoMovieArchetypeLoadMount.part({ halfSpan: 0.28, padLength: 0.55 });
  assert.equal(mount.type, "assembly");
  assert.ok(mount.uses[mount.base]);
  for (const port of ["base", "leftMount", "rightMount"] as const) assert.ok(mount.ports?.[port], port);
  const box = AutoMovieArchetypeLoadMount.loadBox({ length: 0.45, height: 0.35, thickness: 0.2, kg: 12 });
  assert.equal(box.type, "leaf");
  for (const port of ["base", "outer"] as const) assert.ok(box.ports?.[port], port);
  for (const site of ["rest", "grip"] as const) assert.ok(box.sites?.[site], site);
});

test("LoadMount preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeLoadMount.part({ halfSpan: { dimension: "halfSpan" }, padLength: 0.55 });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"halfSpan"'));
  const faulty = AutoMovieArchetypeLoadMount.part({ halfSpan: -1, padLength: 0.55 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  assert.equal(AutoMovieArchetypePart.use(symbolic, { mirror: "x" }).mirror, "x");
});

test("LoadMount.attach builds a clearance-settled Part.attach mount on the wearer saddle site", () => {
  const use = AutoMovieArchetypeLoadMount.attach(
    { type: "reference", target: "part-model", id: "mare" },
    { halfSpan: 0.28, padLength: 0.45 },
  );
  assert.ok(use.attach !== undefined);
  assert.equal(use.attach.wearer.id, "mare");
  assert.equal(use.attach.target, "site");
  assert.equal(use.attach.id, "saddle");
  assert.deepEqual(use.attach.clear, { parts: ["trunk"], toward: [0, 1, 0], gap: 0.002 });
});
