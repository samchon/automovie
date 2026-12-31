import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { partYields } from "../../../internal/test/parts/partYields";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStageSling } from "./AutoMovieArchetypeStageSling";

test("declares a taut hand sling with pouch at origin and grip beside release", () => {
  const cordDiameter = 0.006;
  const part = AutoMovieArchetypeStageSling.part();
  assertObjectPart(part, {
    kg: AutoMovieArchetypeStageSling.REFERENCE.mass!,
    foot: -0.5 * cordDiameter,
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["grip", "pouch", "release"]);
  return readObjects({ sling: part }, ({ site }) => {
    assertTriple(site("sling", "pouch").at, [0, 0.5 * cordDiameter, 0], "pouch");
    assertTriple(site("sling", "pouch").out, [0, 1, 0], "pouch out");
    assert.ok(site("sling", "grip").at[0] > 0, "grip loop sits on +X");
    assert.ok(site("sling", "release").at[0] < 0, "release knot sits on -X");
  });
});

test("declares a yielding limp sling when cord matter is given", () => {
  const cordDiameter = 0.006;
  const part = AutoMovieArchetypeStageSling.part({
    matter: {
      stretch: 1e4,
      bend: 1e-3,
      twist: 1e-3,
      damping: 0.1,
      source: "braided cord",
    },
  });
  assertObjectPart(part, {
    kg: AutoMovieArchetypeStageSling.REFERENCE.mass!,
    foot: -0.5 * cordDiameter,
    tolerance: 2e-3,
  });
  assert.ok("cord" in part.uses);
});

test("supports a folded cord at the loop and carries the knot and pouch", () => {
  const sizes = {
    length: 1.2, pouchLength: 0.2, pouchWidth: 0.065, shaftDiameter: 0.008,
    knot: 0.018, loop: 0.03,
  };
  const cord = { stretch: 1e4, bend: 0.001, twist: 0.001, damping: 0.1, source: "braid test" };
  for (const matter of [undefined, cord]) {
    const part = AutoMovieArchetypeStageSling.part({ ...sizes, matter, kg: 0.11 });
    const { model, site } = prepareArchetype(AutoMovieArchetypeStageSling.create({ ...sizes, matter, mass: 0.11 }, 1));
    const height = matter ? 0.5 : Math.sqrt(0.24);
    const grip = site("grip");
    const release = site("release");
    assert.ok(Math.abs(grip.y - height) <= 1e-9);
    assert.ok(Math.abs(release.y - height) <= 1e-9);
    assert.ok(Math.abs(model.properties!.mass - 0.11) <= 1e-9);
    readObjects({ sling: part }, (built) => {
      assert.ok(Math.abs(built.weigh("sling").mass - 0.11) <= 1e-9);
      assertTriple(built.site("sling", "grip").at,
        matter ? [0, height, 0.119] : [0.023, height, 0], "loop");
      assertTriple(built.site("sling", "release").at,
        matter ? [0, height, -0.1] : [-0.009, height, 0], "knot");
      assertTriple(built.site("sling", "pouch").at, [0, 0.004, 0], "top");
    });
    readPartPieces(part, (extent) => {
      assert.ok(Math.abs(extent("pouch").x.size - 0.065) <= 1e-9);
      assert.ok(Math.abs(extent("knot").x.size - 0.018) <= 1e-9);
    });
    for (const laws of [model.yields, partYields(part)]) {
      const entries = Object.entries(laws);
      assert.equal(entries.length, matter ? 1 : 0);
      for (const [name, law] of entries) {
        assert.match(name, /cord/);
        assert.equal(law.type, "cord");
        assert.deepEqual(law.matter, matter);
        assert.equal(law.held.length, 1);
        assert.deepEqual(law.carries?.map((id) => id.split(":")[0]).sort(), ["knot", "pouch"]);
      }
    }
  }
});
