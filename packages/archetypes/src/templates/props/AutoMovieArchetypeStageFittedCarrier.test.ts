import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readObjects } from "../../internal/test/parts/readObjects";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { portSites } from "../../internal/test/parts/portSites";
import { AutoMovieArchetypeStageFittedCarrier } from "./AutoMovieArchetypeStageFittedCarrier";

test("stands a fitted stage carrier on y = 0 at its reference mass in both details", () => {
  const part = AutoMovieArchetypeStageFittedCarrier.part();
  assert.deepEqual(Object.keys(part.sites!).sort(), ["belt", "mouth", "opening", "seated"]);
  const fixture = openPartFixture({
    low: { part: portSites(part), detail: "low" },
    high: { part: portSites(part), detail: "high" },
  });
  try {
    for (const id of ["low", "high"]) {
      const { mass } = fixture.weigh(id);
      assert.ok(Math.abs(mass - AutoMovieArchetypeStageFittedCarrier.REFERENCE.mass!) <= 1e-6, `${id}: ${mass} kg`);
      const { min, max } = fixture.extent(id);
      assert.ok(Math.abs(min.y) <= 1e-6, `${id} foot at ${min.y}`);
      assert.ok(max.y > 0.8 && max.y < 1.1, `${id} height ${max.y}`);
    }
    const mouth = fixture.port("low", "site:mouth");
    const seated = fixture.port("low", "site:seated");
    const opening = fixture.port("low", "site:opening");
    const belt = fixture.port("low", "site:belt");
    assertTriple(mouth.out, [0, 1, 0], "mouth out");
    assertTriple(seated.out, [0, -1, 0], "seated out");
    assertTriple(opening.out, [0, -1, 0], "opening out");
    assertTriple(belt.out, [-1, 0, 0], "belt out");
    assert.ok(opening.at[1] > seated.at[1] && seated.at[1] > mouth.at[1]);
    assertTriple(fixture.port("high", "site:mouth").at, mouth.at, "high mouth");
  } finally {
    fixture.close();
  }
});

test("fits a short display and separately accepts a measured channel", () => {
  const display = {
    display: 1, gripLength: 0.18, guardThickness: 0.02, bladeWidth: 0.04,
    bladeThickness: 0.014, gap: 0.003, wall: 0.005,
  };
  readObjects({
    fitted: AutoMovieArchetypeStageFittedCarrier.part(display),
    measured: AutoMovieArchetypeStageFittedCarrier.part({ ...display, length: 0.83, opening: 0.05, openingDepth: 0.024 }),
  }, ({ site }) => {
    assertTriple(site("fitted", "mouth").at, [0, 0.805, 0], "blade length");
    assertTriple(site("fitted", "belt").at, [-0.015, 0.777, 0], "fitted channel");
    assertTriple(site("measured", "seated").at, [0, 1.008, 0], "seat");
    assertTriple(site("measured", "opening").at, [0, 1.833, 0], "withdrawn");
    assertTriple(site("measured", "belt").at, [-0.017, 0.8, 0], "measured channel");
  });
});

test("preserves distinct panel colors, mass alias and draw constraints", () => {
  const part = AutoMovieArchetypeStageFittedCarrier.part({
    display: 1.2,
    mass: 0.3,
    colors: { base: "#112233", sides: "#445566", ends: "#778899" },
  });
  assert.equal(part.totalKg, 0.3);
  assert.equal(part.ground?.stands, true);
  assert.ok(part.draw?.constraints && part.draw.constraints.length === 3);
  const baseUse = part.uses.base?.part;
  const leftUse = part.uses["left-wall"]?.part;
  const frontUse = part.uses["front-wall"]?.part;
  assert.ok(baseUse?.type === "leaf" && baseUse.element.color === "#112233");
  assert.ok(leftUse?.type === "leaf" && leftUse.element.color === "#445566");
  assert.ok(frontUse?.type === "leaf" && frontUse.element.color === "#778899");
});

test("carrier binds display and mass in their parent units without consuming omitted defaults", () => {
  const carrier = AutoMovieArchetypeStageFittedCarrier.part({ display: { dimension: "length" }, mass: { dimension: "empty" } });
  assert.deepEqual(carrier.bindings, { display: { dimension: "length" }, mass: { dimension: "empty" } });
  assert.equal(carrier.draw?.fixed?.display, undefined);
  const wrapped = AutoMovieArchetypePart.assemble({
    base: "carrier",
    draw: { family: "stage", units: { length: "m", empty: "kg" }, fixed: { length: 1.2, empty: 0.3 } },
    uses: { carrier: AutoMovieArchetypePart.use(carrier) },
    joins: {},
    sites: { mouth: AutoMovieArchetypePart.ref("carrier", "mouth") },
  });
  readObjects({ wrapped }, ({ weigh, site }) => {
    assert.ok(Math.abs(weigh("wrapped").mass - 0.3) < 1e-9);
    assertTriple(site("wrapped", "mouth").at, [0, 0.888, 0], "display less grip and guard plus floor");
  });
});
