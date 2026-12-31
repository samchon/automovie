import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeFloorHazardPatch } from "./AutoMovieArchetypeFloorHazardPatch";

test("FloorHazardPatch declares puddle, wetFloorPatch and folding wetFloorSign assemblies", () => {
  const puddle = AutoMovieArchetypeFloorHazardPatch.part({ kind: "puddle" });
  assert.equal(puddle.type, "assembly");
  assert.ok(puddle.uses[puddle.base]);
  assert.ok(puddle.sites?.perimeter);
  assert.ok(puddle.sites?.center);

  const patch = AutoMovieArchetypeFloorHazardPatch.part({ kind: "wetFloorPatch" });
  assert.ok(patch.sites?.perimeter);
  assert.ok(patch.sites?.center);

  const sign = AutoMovieArchetypeFloorHazardPatch.part({ kind: "wetFloorSign" });
  assert.ok(sign.sites?.signGrip);
});

test("FloorHazardPatch preserves symbolic measures, faulty values, colors and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeFloorHazardPatch.part({ kind: "wetFloorSign", width: { dimension: "width" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"width"'));
  const faulty = AutoMovieArchetypeFloorHazardPatch.part({ kind: "wetFloorSign", width: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  const colored = AutoMovieArchetypeFloorHazardPatch.part({ kind: "wetFloorSign", colors: { sign: "#fedcba" } });
  assert.ok(JSON.stringify(colored).includes("#fedcba"));
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeFloorHazardPatch.part({ kind: "wetFloorSign" }), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});
