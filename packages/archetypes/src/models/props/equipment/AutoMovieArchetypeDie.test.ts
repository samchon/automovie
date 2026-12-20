import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeDie } from "./AutoMovieArchetypeDie";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function die(mass: number) {
  return compiler.model.compile(AutoMovieArchetypeDie.create({
    location: { file: "src/models/props/equipment/AutoMovieArchetypeDie.test.ts", line: 12, column: 33 },
    mass,
  }));
}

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
  assert.ok(!invalid.success && invalid.errors.some(({ segments }) => segments.includes("mass")));
});
