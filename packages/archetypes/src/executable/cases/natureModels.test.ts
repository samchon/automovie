import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeFlower } from "../../templates/nature/AutoMovieArchetypeFlower";
import { AutoMovieArchetypeGrass } from "../../templates/nature/AutoMovieArchetypeGrass";
import { AutoMovieArchetypeRock } from "../../templates/nature/AutoMovieArchetypeRock";
import { AutoMovieArchetypeShrub } from "../../templates/nature/AutoMovieArchetypeShrub";
import { AutoMovieArchetypeTree } from "../../templates/nature/AutoMovieArchetypeTree";

describe("a plant drawn within its species' bands", (): void => {
  test("admits band middles, preserves mass, and hinges stems within limits", (): void => {
    const fixture = openPartFixture({
      flower: AutoMovieArchetypeFlower.part({
        height: 0.6096,
        bloom: 0.0381,
        leaf: 0.1143,
        massKg: 0.00213,
      }),
      grass: AutoMovieArchetypeGrass.part({
        height: 0.9144,
        width: 0.6858,
        blade: 0.27,
        bladeWidth: 0.00525,
        massKg: 0.2445,
      }),
      shrub: AutoMovieArchetypeShrub.part({
        height: 3.81,
        width: 3.048,
        massKg: 7.4,
      }),
    });
    try {
      assertNear(fixture.weigh("flower").mass, 0.00213, "flower mass");
      fixture.port("flower", "bloom", { stem: -90 });
      fixture.port("flower", "bloom", { stem: 90 });
      fixture.port("flower", "bloom", { stemBend: -30 });
      fixture.port("flower", "bloom", { stemBend: 30 });
      assert.throws(() => fixture.port("flower", "bloom", { stem: 91 }), "stem past limit");

      assertNear(fixture.weigh("grass").mass, 0.2445, "grass mass");
      for (const control of ["blade0", "culm0", "culm4"] as const) {
        fixture.port("grass", "culm0Tip", { [control]: -90 });
        fixture.port("grass", "culm0Tip", { [control]: 90 });
        assert.throws(() => fixture.port("grass", "culm0Tip", { [control]: 91 }), `${control} limit`);
      }

      assertNear(fixture.weigh("shrub").mass, 7.4, "shrub mass");
      for (const control of ["stem0", "stem1", "stem2"] as const) {
        fixture.port("shrub", "base", { [control]: -90 });
        fixture.port("shrub", "base", { [control]: 90 });
        assert.throws(() => fixture.port("shrub", "base", { [control]: 91 }), `${control} limit`);
      }
    } finally {
      fixture.close();
    }
  });
});

describe("a cobble and a boulder", (): void => {
  test("match authored diameter, height, breadth, density and top site across ball and irregular forms", (): void => {
    const fixture = openPartFixture({
      cobbleBall: AutoMovieArchetypeRock.part({
        kind: "cobble",
        form: "ball",
        diameter: 0.125,
        densityKgPerM3: 2650,
      }),
      boulderBall: AutoMovieArchetypeRock.part({
        kind: "boulder",
        form: "ball",
        diameter: 0.5,
        densityKgPerM3: 2650,
      }),
      cobbleIrregular: AutoMovieArchetypeRock.part({
        kind: "cobble",
        form: "irregular",
        outline: "0000000000000001",
        diameter: 0.125,
        densityKgPerM3: 2650,
      }),
      boulderIrregular: AutoMovieArchetypeRock.part({
        kind: "boulder",
        form: "irregular",
        outline: "0000000000000001",
        diameter: 0.5,
        densityKgPerM3: 2650,
      }),
      slabDefault: AutoMovieArchetypeRock.part({
        kind: "cobble",
        form: "irregular",
        outline: "0123456789abcdef",
        diameter: 0.2,
        height: 0.03,
        breadth: 0.12,
        densityKgPerM3: 2650,
      }),
      slabFine: AutoMovieArchetypeRock.part({
        kind: "cobble",
        form: "irregular",
        outline: "0123456789abcdef",
        diameter: 0.2,
        height: 0.03,
        breadth: 0.12,
        corners: 24,
        densityKgPerM3: 2650,
      }),
    });
    try {
      for (const [key, diameter, isBall] of [
        ["cobbleBall", 0.125, true],
        ["boulderBall", 0.5, true],
        ["cobbleIrregular", 0.125, false],
        ["boulderIrregular", 0.5, false],
      ] as const) {
        const extent = fixture.extent(key);
        assertNear(extent.min.y, 0, `${key} floor`);
        assertNear(extent.max.x - extent.min.x, diameter, `${key} width`);
        const mass = fixture.weigh(key).mass;
        if (isBall) {
          assertNear(fixture.port(key, "top").at[1], extent.max.y, `${key} top`);
          assertNear(mass, (2650 * Math.PI * diameter * diameter * diameter) / 6, `${key} ball mass`);
        } else {
          assert.ok(extent.max.y > 0, `${key} irregular height`);
          assertNear(fixture.port(key, "top").at[1], 0.7 * diameter, `${key} top`);
          assert.ok(mass > 0 && mass < 2650 * diameter * diameter * diameter, `${key} irregular mass`);
        }
      }

      for (const key of ["slabDefault", "slabFine"] as const) {
        const extent = fixture.extent(key);
        assertNear(extent.max.x - extent.min.x, 0.2, `${key} x`);
        assertNear(extent.max.y - extent.min.y, 0.03, `${key} y`);
        assertNear(extent.max.z - extent.min.z, 0.12, `${key} z`);
        assertNear(fixture.port(key, "top").at[1], 0.03, `${key} top`);
      }
    } finally {
      fixture.close();
    }
  });
});

// USDA silvics, Allegheny National Forest FHM Table 4, Ishii and Wilson 2001, Hummel 2009.
const SPECIES = {
  whiteOak: {
    height: [24, 30],
    dbh: [0.91, 1.22],
    moisture: [0.64, 0.78],
  },
  douglasFir: {
    height: [50.8, 61.6],
    dbh: [0.871, 1.535],
    moisture: [0.37, 1.15],
  },
} as const;

describe("a tree", (): void => {
  test("stays in its species' bands, weighs by Jenkins allometry, and grows branches only when asked", (): void => {
    const fixture = openPartFixture({
      whiteOak: AutoMovieArchetypeTree.part({ kind: "whiteOak" }),
      douglasFir: AutoMovieArchetypeTree.part({ kind: "douglasFir" }),
      oakBranched: AutoMovieArchetypeTree.part({
        kind: "whiteOak",
        branches: 2,
        branchHeight: 2,
        branchGap: 0.75,
        branchLength: 2,
        branchDiameter: 0.14,
        divergence: 137.5,
        seatOut: 0.45,
      }),
      firBranched: AutoMovieArchetypeTree.part({
        kind: "douglasFir",
        branches: 2,
        branchHeight: 2,
        branchGap: 0.75,
        branchLength: 2,
        branchDiameter: 0.14,
        divergence: 137.5,
        seatOut: 0.45,
      }),
    });
    try {
      for (const kind of ["whiteOak", "douglasFir"] as const) {
        const read = SPECIES[kind];
        const extent = fixture.extent(kind);
        assertNear(extent.min.y, 0, `${kind} floor`);
        const height = extent.max.y - extent.min.y;
        assert.ok(height >= read.height[0] - 1e-6 && height <= read.height[1] + 1e-6, `${kind} height ${height}`);

        const dbhCm = ((read.dbh[0] + read.dbh[1]) / 2) / AutoMovieArchetypeUnits.CENTIMETRE;
        const moisture = (read.moisture[0] + read.moisture[1]) / 2;
        const eq = AutoMovieArchetypeTree.JENKINS[kind];
        const expectedMass = Math.exp(eq.b0 + eq.b1 * Math.log(dbhCm)) * (1 + moisture);
        const actualMass = fixture.weigh(kind).mass;
        assert.ok(Math.abs(actualMass - expectedMass) <= 1e-6 * expectedMass, `${kind} mass ${actualMass} vs ${expectedMass}`);
        assert.ok(!fixture.sites(kind).some((id) => id.startsWith("branch")), `${kind} bare has no branches`);
      }

      for (const key of ["oakBranched", "firBranched"] as const) {
        const sites = fixture.sites(key);
        for (const id of ["bole", "branch0", "branch1", "seat0", "seat1"] as const)
          assert.ok(sites.includes(id), `${key} has ${id}`);
      }
    } finally {
      fixture.close();
    }
  });
});
