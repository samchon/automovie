import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeShield } from "./AutoMovieArchetypeShield";

const KINDS: readonly AutoMovieArchetypeShield.Kind[] = [
  "buckler",
  "round",
  "strapped",
];

test("places the grip behind the board face and exposes forearm support on strapped shields", (): void => {
  for (const kind of KINDS) {
    const shield = AutoMovieArchetypeShield.part({ kind });
    readObjects({ shield }, ({ site }) => {
      const gripZ = site("shield", "grip").at[2];
      const faceZ = site("shield", "face").at[2];
      assert.ok(gripZ < faceZ, `${kind}: grip ${gripZ} behind face ${faceZ}`);
      if (kind === "strapped") {
        assert.ok(site("shield", "forearm").at[2] < faceZ, "strapped forearm behind face");
      }
    });
  }
});

test("slings the shield behind its face with outward normal toward the wearer", (): void => {
  for (const kind of KINDS) {
    readObjects({ shield: AutoMovieArchetypeShield.part({ kind }) }, ({ site }) => {
      const slung = site("shield", "slung");
      const face = site("shield", "face");
      assert.ok(slung.at[2] < 0 && slung.at[2] < face.at[2], `${kind} slung behind face`);
      assert.ok(Math.abs(slung.out[2] + 1) <= 1e-9, `${kind} slung faces -Z`);
    });
  }
});

// The Wallace Collection's bucklers, inches, pounds and ounces.
test.each([["a315", 17.5, 3, 7], ["a316", 20.75, 3, 13]] as const)(
  "has the diameter and weight of %s",
  (_named, inches, pounds, ounces): void => {
    const { INCH, OUNCE, POUND } = AutoMovieArchetypeUnits;
    const expectedDiameter = inches * INCH;
    const expectedMass = pounds * POUND + ounces * OUNCE;
    const buckler = AutoMovieArchetypeShield.part({
      kind: "buckler",
      diameter: expectedDiameter,
      kg: expectedMass,
    });
    const fixture = openPartFixture({ buckler });
    try {
      const extent = fixture.extent("buckler");
      assert.ok(Math.abs(extent.max.x - extent.min.x - expectedDiameter) <= 1e-6, "diameter");
      assert.ok(Math.abs(fixture.weigh("buckler").mass - expectedMass) <= 1e-6, "mass");
    } finally {
      fixture.close();
    }
  },
);

for (const kind of KINDS)
  test(`keeps dual detail invariants on ${kind} shield`, () => {
    const shield = AutoMovieArchetypeShield.part({ kind });
    assertPartDualDetail({ shield });
  });

test("declares pure part variants", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(AutoMovieArchetypePart.model("shield-part", root)));
  const make = (params?: AutoMovieArchetypeShield.IPartParams): IAutoMoviePartUse =>
    AutoMovieArchetypePart.use(AutoMovieArchetypeShield.part(params));
  try {
    requireArchetypeFixture(session.add(AutoMovieArchetypePart.model("shield-part", make())));
    assert.equal(changes(make()), false);
    for (const next of [
      () => make({ kind: "buckler", edge: "plain" }),
      () => make({ kind: "strapped", edge: "bound" }),
    ]) {
      assert.equal(changes(next()), true);
      assert.equal(changes(next()), false);
    }
  } finally {
    session.close();
  }
});
