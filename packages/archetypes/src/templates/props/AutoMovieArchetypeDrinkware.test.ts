import type { IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { assertRoundMass } from "../../internal/test/parts/assertRoundMass";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeDrinkware } from "./AutoMovieArchetypeDrinkware";

// Heights of the makers or of ISO 3591, metres, and the masses of the empty vessels.
test.each([
  [{ kind: "mug" }, 0.31, 3.88 * 0.0254],
  [{ kind: "cup" }, 0.18, 0.055],
  [{ kind: "glass" }, 0.23, 0.12],
  [{ kind: "wineGlass" }, 0.19, 0.155],
  [{ kind: "waterBottle" }, 0.0225, 0.22],
  [{ kind: "wineBottle" }, 0.5, 0.3],
  [{ kind: "beerBottle" }, 0.205, 0.2229],
  [{ kind: "beerBottle", model: "oi30242" }, 0.285, 0.2224],
  [{ kind: "beerBottle", model: "oi30001" }, 0.21, 0.209],
  [{ kind: "beerBottle", model: "berlinSE330" }, 0.22, 0.2265],
] as const)("stands %j on its foot at its size and mass", (params, kg, height) =>
  assertObjectPart(AutoMovieArchetypeDrinkware.part(params), { kg, size: [undefined, height, undefined] }),
);

test("leaves room for the fingers in a mug's handle", () =>
  readObjects({ mug: AutoMovieArchetypeDrinkware.part() }, ({ site, extent }) => {
    // The wall stands 4.445 cm from the axis, then 3 cm of room and half of the 12 mm bar.
    const { at, out } = site("mug", "grip");
    assertTriple(at, [0.04445 + 0.036, 0.04928, 0], "bar", 1e-5);
    assertTriple(out, [1, 0, 0], "away from the mug");
    assert.ok(Math.abs(extent("mug").max.x - (0.04445 + 0.042)) <= 2e-4, "outer face of the bar");
  }));

test("keeps the drinking edge over the hollow of a wine glass", () =>
  readObjects({ glass: AutoMovieArchetypeDrinkware.part({ kind: "wineGlass" }) }, ({ site }) => {
    // The bowl's floor of 2 mm lies on a stem of 5.5 cm, and the rim is 4.6 cm across.
    assertTriple(site("glass", "inside").at, [0, 0.057, 0], "floor of the bowl");
    assertTriple(site("glass", "lip").at, [0, 0.155, 0.022], "front of the rim");
    assertTriple(site("glass", "stem").at, [0, 0.0285, 0], "middle of the stem");
  }));

test("weighs an author's own tumbler by its wall", () =>
  readObjects(
    { steel: AutoMovieArchetypeDrinkware.part({ kind: "glass", diameter: 0.08, height: 0.16, wall: 0.002, matter: "steel" }) },
    ({ weigh }) => {
      const volume: number = Math.PI * (0.04 ** 2 * 0.16 - 0.038 ** 2 * 0.158);
      const { mass, centre } = weigh("steel");
      assertRoundMass(mass, 7850 * volume);
      assert.ok(Math.abs(centre[0]) + Math.abs(centre[2]) <= 1e-9 && centre[1] < 0.08);
    },
  ));

test("mounts another handle where the mug has its own", () => {
  const handle: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.05, height: 0.03, depth: 0.01 },
      material: "wood",
      weight: { type: "measured", kg: 0.02 },
    },
    ports: { base: { frame: { xyz: [0, -0.015, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" } },
    sites: {
      grip: { frame: { xyz: [0.02, 0, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
    },
  });
  readObjects({ mug: AutoMovieArchetypeDrinkware.part({ handle, kg: 0.33 }) }, ({ site, weigh }) => {
    // Its `+X` runs up the wall and its `+Y` away from it.
    assertTriple(site("mug", "grip").at, [0.04445 + 0.015, 0.04928 + 0.02, 0], "grip", 1e-5);
    assert.ok(Math.abs(weigh("mug").mass - 0.33) <= 1e-9);
  });
});

test("accepts specimen beerBottle, custom form, fill output, colors and fracture", () => {
  const specimen = AutoMovieArchetypeDrinkware.part({
    kind: "beerBottle",
    model: "specimen",
    height: 0.246,
    diameter: 0.069,
    neckHeight: 0.06,
    neckDiameter: 0.026,
    wall: 0.0025,
    mass: 0.285,
    fullContents: 0.5,
    fill: 1,
    fracture: AutoMovieArchetypeDrinkware.BREAKING[1],
    colors: { vessel: "#224466", drink: "#d79a2e" },
    detail: "high",
  });
  assert.equal(specimen.totalKg, 0.285);
  assert.ok(specimen.outputs?.length === 1 && specimen.outputs[0]?.channel === "filling");
  assert.ok(specimen.flight && "outcome" in specimen.flight && specimen.flight.outcome?.fracture === 30);
  assert.ok(specimen.fragments?.some(({ id }) => id === "shards"));
  assert.equal(specimen.draw?.choices?.model?.value, "specimen");

  const custom = AutoMovieArchetypeDrinkware.part({
    form: { ...AutoMovieArchetypeDrinkware.FORMS.glass, name: "beer mug", handle: true },
    height: 0.15,
    diameter: 0.085,
    wall: 0.004,
    handleLoop: 0.08,
    handleOpening: 0.03,
    handleDiameter: 0.014,
    fullContents: 0.5,
    fill: 0.5,
    mass: 0.6,
  });
  assert.equal(custom.totalKg, 0.6);
  assert.ok(custom.sites !== undefined && "grip" in custom.sites && "body" in custom.sites);
  assert.ok(custom.outputs?.length === 1);
  assert.ok(custom.draw?.constraints && custom.draw.constraints.length === 15);
});

test("populates draw.fixed from mug reference values when height and diameter are omitted", () => {
  const mug = AutoMovieArchetypeDrinkware.part({
    kind: "mug",
    wall: 0.004,
    handleLoop: 0.052,
    handleOpening: 0.03,
    handleDiameter: 0.012,
    kg: 0.31,
  });
  assert.equal(mug.draw?.fixed?.height, AutoMovieArchetypeDrinkware.REFERENCE.mug.height);
  assert.equal(mug.draw?.fixed?.diameter, AutoMovieArchetypeDrinkware.REFERENCE.mug.diameter);
  assert.equal(mug.draw?.fixed?.mass, 0.31);
  assert.equal(mug.draw?.fixed?.wall, 0.004);
  const bad = AutoMovieArchetypeDrinkware.part({ kind: "mug", diameter: -1 });
  assert.equal(bad.draw?.fixed?.diameter, -1);
});

test("direct Drinkware reference combines vessel dimensions and empty masses", () => {
  const { mug, cup, glass, wineGlass, beerBottle, waterBottle, wineBottle } = AutoMovieArchetypeDrinkware.REFERENCE;
  assert.equal(mug.height, 3.88 * 0.0254);
  assert.equal(mug.diameter, 3.5 * 0.0254);
  assert.equal(beerBottle.neckDiameter, 0.026);
  assert.equal(Object.hasOwn(beerBottle, "mass"), false);
  assert.deepEqual([mug.mass, cup.mass, glass.mass, wineGlass.mass, waterBottle.mass, wineBottle.mass],
    [0.31, 0.18, 0.23, 0.19, 0.0225, 0.5]);
});
