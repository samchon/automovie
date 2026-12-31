import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeJumpRopeHandle } from "./AutoMovieArchetypeJumpRopeHandle";

test("The cord mount accepts a fixed child beyond the freely held barrel", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeJumpRopeHandle.part({
      length: 0.18, diameter: 0.028,
      massKg: 0.075,
      color: "#125368",
      material: "wood",
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 0.075, "whole mass");
    assert.ok(Object.values(product.solids!).flat().some((solid) => solid.material === "wood"));
    const painted = Object.entries(product.looks!).filter(([id]) => id.includes("barrel"));
    assert.ok(painted.length > 0);
    for (const [id, look] of painted) assert.equal(look.color, "#125368", id);
    const grip = product.sites!.find(({ id }) => id === "grip");
    assert.ok(grip?.surface?.type === "line");
    assert.equal(grip.surface.points.length, 2);
    assertNear(grip.surface.points[1]!.x - grip.surface.points[0]!.x, 0.18, "grip length");
    assertNear(grip.surface.radius, 0.014, "grip radius");
    assert.deepEqual(grip.holds, { turnX: { type: "open" } });
    readPart(part, (reader) => {
      reader.stands("cordMount", [0, 0, 0.09]);
    });
    const joined = AutoMovieArchetypePart.assemble({
      base: "handle",
      uses: {
        handle: AutoMovieArchetypePart.use(part),
        end: AutoMovieArchetypePart.use(AutoMovieArchetypeJumpRopeHandle.part({ length: 0.06, diameter: 0.01, massKg: 0.02 })),
      },
      joins: { cord: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("handle", "cordMount"), AutoMovieArchetypePart.ref("end", "base")) },
      ports: { end: AutoMovieArchetypePart.ref("end", "grip") },
    });
    readPart(joined, (reader) => {
      reader.stands("end", [0, 0, 0.09]);
      assertNear(reader.weigh().mass, 0.095, "handle and fitting");
    });
  } finally {
    compiler.close();
  }
});
