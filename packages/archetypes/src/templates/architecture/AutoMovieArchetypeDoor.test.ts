import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeDoor } from "./AutoMovieArchetypeDoor";

test("Framed hinged or sliding door with leaf, aperture and hardware contacts composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeDoor.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "aperture", "pull", "push", "knockPanel"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["aperture", "pull", "push", "knockPanel"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of ["hinge", "latch", "latchBolt"] as const) assert.ok(assembly.controls?.[control], "missing control " + control);

  const sliding = AutoMovieArchetypeDoor.part({ kind: "sliding" });
  assert.ok(sliding.controls?.slide, "sliding door declares slide control");
});

test("Framed hinged or sliding door with leaf, aperture and hardware contacts preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeDoor.part({ width: { dimension: "width" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"width"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeDoor.part({ width: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeDoor.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});