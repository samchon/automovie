import assert from "node:assert/strict";
import { test } from "vitest";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLadder } from "./AutoMovieArchetypeLadder";

test("Fixed or leaning ladder with side rails and numbered rung contacts composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeLadder.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "leftRail", "rightRail"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  assert.deepEqual(assembly.sites?.rung, { use: "ladder", name: "rung", each: "copy" });
  const fixture = openPartFixture({ ladder: assembly });
  try {
    assert.deepEqual(fixture.sites("ladder").filter((id) => id.startsWith("rung")),
      ["rung1", "rung2", "rung3", "rung4", "rung5", "rung6", "rung7", "rung8"]);
  } finally {
    fixture.close();
  }
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("the entire rung course follows the foot and keeps each climber frame", () => {
  for (const [kind, rungs, lean] of [["fixed", 10, 0], ["leaning", 4, 0.25]] as const) {
    const ladder = AutoMovieArchetypeLadder.part({ kind, rungs, spacing: 0.3, width: 0.41 });
    const fixture = openPartFixture({ ladder });
    try {
      const rise = Math.sqrt(1 - lean * lean);
      const names = Array.from({ length: rungs }, (_, index) => "rung" + (index + 1));
      assert.deepEqual(fixture.sites("ladder").filter((name) => name.startsWith("rung")), names);
      for (const [index, name] of names.entries()) {
        const port = fixture.port("ladder", name);
        const distance = (index + 1) * 0.3;
        assertTriple(port.at, [0, distance * rise, -distance * lean], name, 1e-9);
        assertTriple(port.along, [1, 0, 0], name, 1e-9);
        assertTriple(port.out, [0, lean, rise], name, 1e-9);
      }
    } finally {
      fixture.close();
    }
  }
});

test("Fixed or leaning ladder with side rails and numbered rung contacts preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeLadder.part({ width: { dimension: "width" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"width"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeLadder.part({ width: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeLadder.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});
