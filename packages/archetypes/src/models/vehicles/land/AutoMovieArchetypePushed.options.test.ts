import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readModelAndPart } from "../../../internal/test/archetypes/readModelAndPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readTreads } from "../../../internal/test/equipment-parts/readTreads";
import { AutoMovieArchetypeShoppingTrolley } from "./AutoMovieArchetypeShoppingTrolley";
import { AutoMovieArchetypeWheelbarrow } from "./AutoMovieArchetypeWheelbarrow";

test("pushed trolley sizes all four castors while the handle and wire basket stay put", () => {
  const colors = { handle: "#fc8a21", wire: "#314558", steel: "#717080" };
  for (const [castor, diameter] of [["mm100", 0.1], ["mm125", 0.125]] as const) {
    const { model, site, affordance } = prepareArchetype(AutoMovieArchetypeShoppingTrolley.create({
      ...AutoMovieArchetypeShoppingTrolley.REFERENCE, colors, castor, id: castor,
    }, 7));
    assertNear(model.dimensions.wheelDiameter!, diameter, castor);
    assertNear(model.properties!.mass, 23, "trolley");
    assertNear(affordance("grip").aperture!, 0.03, "handle diameter");
    for (const [name, x] of [["leftGrip", 0.1525], ["grip", 0], ["rightGrip", -0.1525]] as const) {
      const p = site(name, { frontLeftSwivel: [90], frontLeftSpin: [180] });
      assertTriple([p.x, p.y, p.z], [x, 1, -0.56], name);
    }
    for (const hex of Object.values(colors))
      assert.ok(model.materials.some((material) => material.baseColor.hex === hex), hex);
  }
  const small = AutoMovieArchetypeShoppingTrolley.part({ castor: "mm100", colors, wires: { across: 5, along: 6, up: 3 } });
  const large = AutoMovieArchetypeShoppingTrolley.part({ castor: "mm125", colors, wires: { across: 5, along: 6, up: 3 } });
  for (const [part, radius] of [[small, 0.05], [large, 0.0625]] as const)
    assert.deepEqual(readTreads(part).map((tread) => tread.radius), [radius, radius, radius, radius]);
  const fixture = openPartFixture({ small, large });
  try {
    for (const name of ["grip", "leftGrip", "rightGrip", "load"])
      assert.deepEqual(fixture.port("small", name), fixture.port("large", name));
    const scene = requireArchetypeFixture(fixture.compiler.parts.appearance("large"));
    const palette = new Map(scene.materials.map((m) => [m.id, m.baseColor.hex]));
    const painted = (color: string) => scene.parts.filter((p) => palette.get(p.material ?? "") === color);
    assert.deepEqual(painted(colors.handle).map((p) => p.id.split(":").at(-1)), ["body-handle"]);
    // Eleven floor wires, two horizontal courses on all sides and one upright at each corner.
    assert.equal(painted(colors.wire).length, 11 + 2 * 4 + 2 * (4 + 5));
    assert.equal(painted(colors.steel).filter((p) => p.id.endsWith("body-railFront")).length, 1);
  } finally {
    fixture.close();
  }
  refusePart(AutoMovieArchetypeShoppingTrolley.part({ castor: "mm125", castorLeg: 0.05, castorRise: 0.04 }), /crown stands/);
  // @ts-expect-error A catalogue key can arrive from a production outside TypeScript.
  refusePart(AutoMovieArchetypeShoppingTrolley.part({ castor: "mm150", wheelDiameter: 0.15 }), /castor|mm150/);
  // @ts-expect-error Unknown rear fittings cannot silently turn into fixed forks.
  refusePart(AutoMovieArchetypeShoppingTrolley.part({ rearCastors: "locked" }), /rearCastors|locked/);
});

test("pushed wheelbarrow keeps both grips behind the raised tray with separate finishes", () => {
  const colors = { rubber: "#251322", steel: "#847a83", tray: "#b6ab52" };
  const sizes = {
    colors, handleSpacing: 0.56, handleHeight: 0.66, gripLength: 0.15,
    length: 1.6, wheelDiameter: 0.4, trayHeight: 0.37, sheet: 0.002, trayFloorLength: 0.5, trayBehind: 0.3,
  };
  const part = AutoMovieArchetypeWheelbarrow.part(sizes);
  readModelAndPart(AutoMovieArchetypeWheelbarrow.create(sizes), part, ({ site, source }) => {
    assertTriple(site("leftGrip"), [0.28, 0.66, -0.725], source);
    assertTriple(site("rightGrip"), [-0.28, 0.66, -0.725], source);
    assertTriple(site("load"), [0, 0.372, 0.05], source);
  });
  const fixture = openPartFixture({ part });
  try {
    assertTriple(fixture.port("part", "leftGrip").at, [0.28, 0.66, -0.725], "left hand");
    assertTriple(fixture.port("part", "rightGrip").at, [-0.28, 0.66, -0.725], "right hand");
    assertTriple(fixture.port("part", "load").at, [0, 0.372, 0.05], "tray centre");
    const scene = requireArchetypeFixture(fixture.compiler.parts.appearance("part"));
    const palette = new Map(scene.materials.map((m) => [m.id, m.baseColor.hex]));
    for (const [name, color] of [
      ["body-tray", colors.tray], ["body-handleLeft", colors.steel],
      ["body-gripRight", colors.rubber], ["wheelSpin-tyre", colors.rubber],
    ] as const) {
      const parts = scene.parts.filter(({ id }) => id.includes(name));
      assert.ok(parts.length, name);
      for (const p of parts) assert.equal(palette.get(p.material ?? ""), color, p.id);
    }
  } finally {
    fixture.close();
  }
  refusePart(AutoMovieArchetypeWheelbarrow.part({ trayHeight: 0.02, frameTube: 0.03 }), /tray lies/);
});
