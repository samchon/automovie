import assert from "node:assert/strict";
import { test } from "vitest";

import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStageBladeProp } from "./AutoMovieArchetypeStageBladeProp";

test.each(AutoMovieArchetypeStageBladeProp.KINDS)(
  "stands a %s padded blade at its reference length and mass with expected sites",
  (kind) => {
    const ref = AutoMovieArchetypeStageBladeProp.REFERENCE[kind];
    const part = AutoMovieArchetypeStageBladeProp.part({ kind });
    assertObjectPart(part, {
      kg: ref.mass,
      size: [undefined, ref.length, undefined],
      tolerance: 2e-3,
    });
    const expectedSites =
      kind === "foil" || kind === "epee" ? ["grip", "tip"] : ["edge", "grip", "tip"];
    assert.deepEqual(Object.keys(part.sites!).sort(), expectedSites);
  },
);

test("places sabre tip at top and cutting edge facing +Z", () =>
  readObjects({ sabre: AutoMovieArchetypeStageBladeProp.part({ kind: "sabre" }) }, ({ site }) => {
    assertTriple(site("sabre", "tip").at, [0, AutoMovieArchetypeStageBladeProp.REFERENCE.sabre.length, 0], "tip");
    assertTriple(site("sabre", "tip").out, [0, 1, 0], "tip out");
    assertTriple(site("sabre", "edge").out, [0, 0, 1], "edge out");
  }));

for (const detail of ["low", "high"] as const)
  test(`keeps the foil's circular root inside the stated diameter at ${detail} detail`, () => {
    const part = AutoMovieArchetypeStageBladeProp.part({
      kind: "foil",
      length: AutoMovieArchetypeStageBladeProp.REFERENCE.foil.length,
      kg: AutoMovieArchetypeStageBladeProp.REFERENCE.foil.mass,
      gripLength: 0.18,
      bladeWidth: 0.024,
      bladeThickness: 0.024,
    });
    readPartPieces(part, (_extent, points) => {
      const root = points("shaft").filter(([, y]) => Math.abs(y - 0.18) < 1e-7);
      assert.ok(root.length > 0);
      const radii = root.map(([x, , z]) => Math.hypot(x, z));
      assert.ok(Math.abs(Math.max(...radii) - 0.012) < 1e-7);
    }, detail);
    readObjects({ foil: part }, ({ site }) => {
      assert.ok(Math.abs(site("foil", "tip").at[1] - AutoMovieArchetypeStageBladeProp.REFERENCE.foil.length) < 1e-9);
    });
  });

test("places the sabre's grip, shoulder edge and cap at independently supplied sizes", () =>
  readObjects({
    sabre: AutoMovieArchetypeStageBladeProp.part({
      kind: "sabre",
      length: 1.12,
      gripLength: 0.18,
      bladeWidth: 0.032,
      bladeThickness: 0.016,
      shoulder: 0.82,
      shoulderWidth: 0.023,
      edgeStart: 0.36,
      tipDiameter: 0.016,
    }),
  }, ({ site }) => {
    assertTriple(site("sabre", "grip").at, [0, 0.09, 0], "grip");
    assertTriple(site("sabre", "edge").at, [0, 0.74, 0.0120625], "edge");
    assertTriple(site("sabre", "tip").at, [0, 1.12, 0], "cap");
  }));

test("keeps the hand clear of the bow and the striking edge above the binding", () =>
  readObjects({
    bow: AutoMovieArchetypeStageBladeProp.part({
      kind: "sabre", length: 1.1, bowReach: 0.085, guardWidth: 0.12,
      guardDepth: 0.045, guardThickness: 0.01, gripDiameter: 0.032, gripLength: 0.2,
    }),
    bound: AutoMovieArchetypeStageBladeProp.part({
      kind: "shinai", length: 1.2, edgeStart: 0.8, bindingWidth: 0.04,
      bindingDiameter: 0.055, shoulderWidth: 0.042,
    }),
  }, ({ site, extent }) => {
    assert.ok(Math.abs(extent("bow").max.z - 0.09) < 1e-5);
    assertTriple(site("bow", "grip").at, [0, 0.1, 0], "grip");
    assertTriple(site("bound", "edge").at, [0, 1, 0.021445859872611463], "edge");
  }));
