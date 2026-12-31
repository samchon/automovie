import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeEquid } from "./AutoMovieArchetypeEquid";

test("Equid part returns a reusable assembly with its public base and preserves authored inputs", () => {
  const assembly = AutoMovieArchetypeEquid.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base]);
  const symbolic = AutoMovieArchetypeEquid.part({ withersHeight: { dimension: "withersHeight" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"withersHeight"'));
  const faulty = AutoMovieArchetypeEquid.part({ withersHeight: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  assert.equal(AutoMovieArchetypePart.use(assembly, { mirror: "x" }).mirror, "x");
});

test("Equid wraps jointFrames draw directly and forwards bare sites and symmetries", () => {
  const assembly = AutoMovieArchetypeEquid.part();
  assert.equal(assembly.base, "drawn");
  const drawn = assembly.uses["drawn"]!;
  assert.equal(drawn.draw?.family, "jointFrames");
  assert.ok(assembly.rig?.symmetries && assembly.rig.symmetries.length > 0);
  for (const site of ["poll", "headgear", "leftForeHoof", "rightForeHoof", "leftHindHoof", "rightHindHoof"])
    assert.ok(assembly.sites?.[site], site);
});

test("Equid publishes wearerRings with default and attached tack", () => {
  const bare = AutoMovieArchetypeEquid.part();
  assert.ok(bare.wearerRings?.saddle !== undefined && bare.wearerRings.barrel !== undefined);
  const loaded = AutoMovieArchetypeEquid.part({
    saddleAttachment: AutoMovieArchetypePart.frame({ base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" } }),
  });
  assert.ok(loaded.wearerRings?.saddle !== undefined && loaded.wearerRings.barrel !== undefined);
});
