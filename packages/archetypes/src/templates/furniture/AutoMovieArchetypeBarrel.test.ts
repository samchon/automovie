import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeBarrel } from "./AutoMovieArchetypeBarrel";

const INCH = 0.0254;
const POUND = 0.45359237;

test("stands each listed drum and a keg at its height and tare", (): void => {
  for (const [params, radius, height, mass] of [
    [{}, 11.25 * INCH, 34.75 * INCH, 38.4 * POUND],
    [{ model: "DWG20443" }, 11.25 * INCH, 35.25 * INCH, 43 * POUND],
    [{ kind: "keg" }, 0.1905, 0.6, 12],
    [{ kind: "keg", height: 0.597, diameter: 0.379, mass: 11 }, 0.1895, 0.597, 11],
  ] as const)
    readPart(AutoMovieArchetypeBarrel.part(params), (barrel) => {
      assert.ok(Math.abs(barrel.weigh().mass - mass) <= 1e-6);
      assert.deepEqual(barrel.sites(), ["leftGrip", "rightGrip", "top"]);
      barrel.stands("top", [0, height, 0], [0, 1, 0]);
      barrel.stands("leftGrip", [radius, height, 0], [1, 0, 0]);
      barrel.stands("rightGrip", [-radius, height, 0], [-1, 0, 0]);
    });
});

test("adds what stands in a barrel to its tare and lowers its centre", (): void =>
  readPart(AutoMovieArchetypeBarrel.part({ kind: "keg", contents: { mass: 20, depth: 0.2 } }), (keg) => {
    const { mass, centre } = keg.weigh();
    assert.ok(Math.abs(mass - 32) <= 1e-9);
    // The shell is even about 0.3 m, and the contents stand 10 cm over a head of 1.8 mm.
    assert.ok(Math.abs(centre[1] - (12 * 0.3 + 20 * 0.1018) / 32) <= 1e-6, `${centre[1]}`);
  }));

test("refuses contents of a barrel without a depth", (): void =>
  refusePart(AutoMovieArchetypeBarrel.part({ contents: { mass: 5, depth: 0 } }), /heights must increase/));

test("publishes steel drum model choice directly on assembly draw without a drawn wrapper", (): void => {
  const drum = AutoMovieArchetypeBarrel.part({ model: "DWG20443" });
  assert.notEqual(drum.base, "drawn");
  assert.ok(!("drawn" in drum.uses));
  assert.equal(drum.draw?.family, "steelDrum");
  assert.equal(drum.draw?.choices?.model?.value, "DWG20443");
});

test("exposes dynamic filling channel, colours, specimen sizing, and cavity constraints", (): void => {
  const filled = AutoMovieArchetypeBarrel.part({
    kind: "keg",
    color: "#334455",
    contents: { mass: 20, depth: 0.2, color: "#cc8833", filling: true },
  });
  assert.ok("contents" in filled.uses);
  assert.ok("filling" in (filled.controls ?? {}));
  assert.equal(filled.draw?.limits?.load?.minimum, 0);
  readPart(filled, (keg) => {
    assert.ok(Math.abs(keg.weigh().mass - 12) <= 1e-6);
  });
  const wallLeaf = filled.uses["body-wall"]!.part;
  assert.ok(wallLeaf.type === "leaf" && wallLeaf.element.color === "#334455");

  const specimen = AutoMovieArchetypeBarrel.part({
    kind: "steelDrum",
    sizes: "specimen",
    diameter: 0.5,
    height: 0.8,
    wall: 0.002,
    mass: 15,
  });
  assert.equal(specimen.draw?.choices?.model, undefined);
  readPart(specimen, (drum) => {
    assert.ok(Math.abs(drum.weigh().mass - 15) <= 1e-6);
  });

  refusePart(
    AutoMovieArchetypeBarrel.part({ kind: "keg", height: 0.3, wall: 0.01, contents: { mass: 5, depth: 0.29 } }),
    /The contents stand between the two heads/,
  );
  refusePart(
    AutoMovieArchetypeBarrel.part({ kind: "keg", contents: { mass: -1 } }),
    /Weighed contents/,
  );
});
