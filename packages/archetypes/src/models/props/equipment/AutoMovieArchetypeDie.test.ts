import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { markCentre } from "../../../internal/test/archetypes/markCentre";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeDie } from "./AutoMovieArchetypeDie";

test("paints each number's pips on its own face, opposite faces adding to seven", () => {
  const side = 0.02;
  const spacing = 0.005;
  const fixture = openPartFixture({
    die: AutoMovieArchetypeDie.part({
      kg: 0.01,
      side,
      edge: 0.001,
      pip: 0.003,
      pipSpacing: spacing,
    }),
  });
  try {
    const ref = { type: "reference", target: "part-model", id: "die" } as const;
    const scene = requireArchetypeFixture(
      fixture.compiler.model.product(ref, { type: "scene" }),
    );
    const reader = requireArchetypeFixture(
      fixture.compiler.model.prepare(ref, { tables: ["mesh"], sites: [] }),
    );
    const faces = [
      [1, "y", 1],
      [2, "z", 1],
      [3, "x", 1],
      [4, "x", -1],
      [5, "z", -1],
      [6, "y", -1],
    ] as const;
    for (const [number, axis, toward] of faces) {
      const pips = scene.parts
        .map(({ id }) => id)
        .filter((id) => id.startsWith(`pip${number}At`));
      assert.equal(pips.length, number);
      for (const pip of pips) {
        const at = markCentre(reader, pip);
        const fromMiddle = { ...at, y: at.y - side / 2 };
        for (const other of ["x", "y", "z"] as const)
          assert.ok(
            other === axis
              ? Math.abs(fromMiddle[other] - (toward * side) / 2) <= 1e-4
              : Math.abs(fromMiddle[other]) <= spacing + 1e-9,
            `${pip} along ${other}`,
          );
      }
    }
  } finally {
    fixture.close();
  }
});

test("centres a 16 mm die on its lower face with matching pinch and stack sockets", () => {
  const fixture = openPartFixture({ die: AutoMovieArchetypeDie.part({ kg: 0.005 }) });
  try {
    const ref = { type: "reference", target: "part-model", id: "die" } as const;
    const scene = requireArchetypeFixture(
      fixture.compiler.model.product(ref, { type: "scene" }),
    );
    const reader = requireArchetypeFixture(
      fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
    );
    const cubeParts = scene.parts
      .map(({ id }) => id)
      .filter((id) => id === "cube" || id.startsWith("cube:"));
    for (const axis of ["x", "y", "z"] as const) {
      const ext = archetypeExtent(reader, axis, cubeParts);
      assert.ok(Math.abs(ext.low - (axis === "y" ? 0 : -ext.high)) <= 1e-12, axis);
      assert.ok(Math.abs(ext.size - 0.016) <= 1e-12, axis);
    }
    const cubeY = archetypeExtent(reader, "y", cubeParts);
    const cubeX = archetypeExtent(reader, "x", cubeParts);
    const affordances = requireArchetypeFixture(
      fixture.compiler.model.product(ref, { type: "affordances" }),
    );
    const site = (name: string) => affordances.find(({ id }) => id === name)!;
    assert.ok(Math.abs(site("top").frame.translation.y - cubeY.high) <= 1e-12);
    assert.ok(Math.abs(site("rest").frame.translation.y - cubeY.low) <= 1e-12);
    const grip = site("grip");
    assert.ok(grip.surface?.type === "line");
    assert.ok(Math.abs(2 * grip.surface.radius - cubeX.size) <= 1e-12);
    assert.equal(fixture.weigh("die").mass, 0.005);
  } finally {
    fixture.close();
  }
  refusePart(AutoMovieArchetypeDie.part({ kg: 0 }), /mass|positive|kg|must be/i);
});
