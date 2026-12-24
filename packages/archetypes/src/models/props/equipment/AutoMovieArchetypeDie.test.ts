import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { markCentre } from "../../../internal/test/archetypes/markCentre";
import { AutoMovieArchetypeDie } from "./AutoMovieArchetypeDie";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function die(mass: number) {
  return compiler.model.compile(AutoMovieArchetypeDie.create({
    location: { file: "src/models/props/equipment/AutoMovieArchetypeDie.test.ts", line: 12, column: 33 },
    mass,
  }));
}

test("paints each number's pips on its own face, opposite faces adding to seven", () => {
  const side = 0.02;
  const spacing = 0.005;
  const cube = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeDie.create({
    location: { file: "src/models/props/equipment/AutoMovieArchetypeDie.test.ts", line: 22, column: 64 },
    mass: 0.01,
    fixed: { side, edge: 0.001, pip: 0.003, pipSpacing: spacing },
  })));
  const reader = requireArchetypeFixture(compiler.model.prepare(cube, { tables: ["mesh"], sites: [] }));
  const faces = [
    [1, "y", 1],
    [2, "z", 1],
    [3, "x", 1],
    [4, "x", -1],
    [5, "z", -1],
    [6, "y", -1],
  ] as const;
  for (const [number, axis, toward] of faces) {
    const pips = cube.model.parts.map(({ id }) => id).filter((id) => id.startsWith(`pip-${number}-`));
    assert.equal(pips.length, number);
    for (const pip of pips) {
      const at = markCentre(reader, pip);
      const fromMiddle = { ...at, y: at.y - side / 2 };
      for (const other of ["x", "y", "z"] as const)
        assert.ok(
          other === axis
            ? Math.abs(fromMiddle[other] - (toward * side) / 2) <= 1e-9
            : Math.abs(fromMiddle[other]) <= spacing + 1e-9,
          `${pip} along ${other}`,
        );
    }
  }
});

test("centres a 16 mm die on its lower face with matching pinch and stack sockets", () => {
  const cube = requireArchetypeFixture(die(0.005));
  const { min, max } = requireArchetypeFixture(compiler.model.product(cube, { type: "restExtent" }));
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(min[axis] - (axis === "y" ? 0 : -max[axis])) <= 1e-12, axis);
    assert.ok(Math.abs(max[axis] - min[axis] - 0.016) <= 1e-12, axis);
  }
  const site = (name: string) => cube.model.affordances.find(({ id }) => id === name)!;
  assert.ok(Math.abs(site("top").frame.translation.y - max.y) <= 1e-12);
  assert.ok(Math.abs(site("base").frame.translation.y - min.y) <= 1e-12);
  assert.ok(Math.abs(site("grip").aperture! - (max.x - min.x)) <= 1e-12);
  assert.equal(cube.model.properties!.mass, 0.005);
  const invalid = die(0);
  assert.ok(requireDrawnFaults(invalid).some(({ segments }) => segments.includes("mass")));
});
