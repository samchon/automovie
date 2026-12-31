import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { partYields } from "../../../internal/test/parts/partYields";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStageSpongeRammer } from "./AutoMovieArchetypeStageSpongeRammer";

test("stands a 6-pdr sponge and rammer at its published length and mass", () => {
  const part = AutoMovieArchetypeStageSpongeRammer.part();
  assertObjectPart(part, {
    kg: 4.5 * 0.45359237,
    size: [undefined, 1.9558, undefined],
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["face", "grip", "rammer", "sponge", "tip"]);
});

test("coincides face/rammer at the bottom and tip/sponge at the top", () => {
  const length = 1.9558;
  return readObjects({ rammer: AutoMovieArchetypeStageSpongeRammer.part() }, ({ site }) => {
    assertTriple(site("rammer", "face").at, [0, 0, 0], "face");
    assertTriple(site("rammer", "rammer").at, [0, 0, 0], "rammer");
    assertTriple(site("rammer", "face").out, [0, -1, 0], "face out");
    assertTriple(site("rammer", "tip").at, [0, length, 0], "tip");
    assertTriple(site("rammer", "sponge").at, [0, length, 0], "sponge");
    assertTriple(site("rammer", "tip").out, [0, 1, 0], "tip out");
  });
});

test("binds measured squeeze to sponge in StageSpongeRammer", () => {
  const squeeze = {
    type: "squeeze", area: 0.0002, greatest: 0.002, source: "indentation test",
    readings: [{ load: 2, depth: 0.0005 }, { load: 5, depth: 0.001 }],
  } as const;
  const part = AutoMovieArchetypeStageSpongeRammer.part({ squeeze });
  const measured = Object.entries(partYields(part));
  assert.equal(measured.length, 1);
  for (const [name, value] of measured) {
    assert.match(name, /sponge/);
    assert.deepEqual(value, squeeze);
  }
  assert.deepEqual(Object.keys(partYields(AutoMovieArchetypeStageSpongeRammer.part())), []);
  for (const law of [undefined, squeeze]) {
    const params = {
      length: 1.6, shaftDiameter: 0.034, rammerLength: 0.12, rammerDiameter: 0.07,
      neckDiameter: 0.055, spongeLength: 0.18, spongeDiameter: 0.05, loops: 0.012,
      woolMass: 0.3, build: { neck: 0.45 }, squeeze: law,
    };
    const { model, site } = prepareArchetype(AutoMovieArchetypeStageSpongeRammer.create({ ...params, mass: 1.6 }, 1));
    const staff = AutoMovieArchetypeStageSpongeRammer.part({ ...params, kg: 1.6 });
    assert.deepEqual(model.yields, law ? { sponge: law } : {});
    assert.deepEqual(Object.values(partYields(staff)), law ? [law] : []);
    assert.ok(Math.abs(model.properties!.mass - 1.6) <= 1e-9);
    readObjects({ staff }, (built) => {
      assert.ok(Math.abs(built.weigh("staff").mass - 1.6) <= 1e-9);
      for (const [name, y] of [
        ["face", 0], ["rammer", 0], ["grip", 0.77], ["tip", 1.6], ["sponge", 1.6],
      ] as const) {
        const at = site(name);
        assertTriple([at.x, at.y, at.z], [0, y, 0], name);
        assertTriple(built.site("staff", name).at, [0, y, 0], name);
      }
    });
  }
});
