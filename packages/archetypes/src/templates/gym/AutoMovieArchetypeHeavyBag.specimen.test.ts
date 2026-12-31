import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeHeavyBag } from "./AutoMovieArchetypeHeavyBag";

test("Four chain strands share the suspended mass and reach opposite points on the rim", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeHeavyBag.part({
      height: 1.4, diameter: 0.4, swingTravel: 42, twistTravel: 105,
      chain: { length: 0.35, diameter: 0.012, mass: 2.4, strands: 4 },
      massKg: 49,
      colors: { bag: "#125368", chain: "#235391" },
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 49, "whole mass");
    for (const [member, color] of [
      ["bag/bag", "#125368"],
      ["chain0", "#235391"],
      ["chain1", "#235391"],
      ["chain2", "#235391"],
      ["chain3", "#235391"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    readPart(part, (reader) => {
      reader.port("target", { swing: -42 });
      reader.port("target", { swing: 42 });
      reader.refuses({ swing: -43 }, { swing: 43 });
      reader.port("target", { sway: -42 });
      reader.port("target", { sway: 42 });
      reader.refuses({ sway: -43 }, { sway: 43 });
      reader.port("target", { twist: -105 });
      reader.port("target", { twist: 105 });
      reader.refuses({ twist: -106 }, { twist: 106 });
    });
    const chain = Object.entries(product.masses!).filter(([id]) => /chain\d/.test(id));
    assert.equal(chain.length, 4);
    for (const [id, mass] of chain) assertNear(mass, 0.6, id);
    readPartPieces(part, (piece) => {
      for (const [id, x, z] of [
        ["chain0", 0, 0.097], ["chain1", 0.097, 0],
        ["chain2", 0, -0.097], ["chain3", -0.097, 0],
      ] as const) {
        const rod = piece(id);
        assertTriple([
          (rod.x.high + rod.x.low) / 2,
          (rod.y.high + rod.y.low) / 2,
          (rod.z.high + rod.z.low) / 2,
        ], [x, -0.175, z], id);
      }
      assertNear(piece("chain0").x.size, 0.012, "link diameter");
    });
    const chainSizes = { length: 0.35, diameter: 0.012, mass: 2.4 };
    const one = readPartProducts(compiler, AutoMovieArchetypeHeavyBag.part({ chain: { ...chainSizes, strands: 1 }, massKg: 49 }));
    assert.deepEqual(one.errors, []);
    const links = Object.entries(one.masses!).filter(([id]) => /chain\d/.test(id));
    assert.equal(links.length, 1);
    assert.ok(links[0]![0].includes("chain0"));
    assertNear(links[0]![1], 2.4, "one strand carries the chain mass");
    assertNear(one.weight!.mass, 49, "bag with one strand");
    const direct = readPartProducts(compiler, AutoMovieArchetypeHeavyBag.part({ massKg: 49 }));
    assert.deepEqual(direct.errors, []);
    assert.ok(Object.keys(direct.solids!).every((id) => !/chain\d/.test(id)));
    assertNear(direct.weight!.mass, 49, "bag without chain");
    for (const strands of [0, 1.5]) {
      const broken = AutoMovieArchetypeHeavyBag.part({ chain: { ...chainSizes, strands } });
      const result = compiler.model.compile(AutoMovieArchetypePart.model("invalid", AutoMovieArchetypePart.use(broken)));
      assert.ok(!result.success);
      assert.ok(result.errors.some(({ kind, segments, value }) =>
        kind === "range" && segments.at(-1) === "strands" && value === strands,
      ), JSON.stringify(result.errors));
    }
  } finally {
    compiler.close();
  }
});
