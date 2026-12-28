import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import { AutoMovieArchetypeHorse } from "../../models/animals/equid/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeCamel } from "../../models/animals/wildlife/AutoMovieArchetypeCamel";
import { EQUID_INPUTS } from "./internal/EQUID_INPUTS";

type Tack = keyof typeof EQUID_INPUTS.equipment;
const RIDING = ["saddle", "both", "double", "trick"] as const;
const ALL_TACKS = [
  ...RIDING,
  "sidesaddle",
  "pack",
  "harness",
  "bareback",
  "surcingle",
  "bare",
] as const;

const HORSE_BASE = {
  withersHeight: EQUID_INPUTS.horse.withersHeight,
  girth: EQUID_INPUTS.horse.girth,
  massKg: EQUID_INPUTS.horse.mass,
} as const;

function horsePart(tack: Tack, fittings?: AutoMovieArchetypeEquid.ITack["fittings"]) {
  return AutoMovieArchetypeHorse.part({
    ...HORSE_BASE,
    tack: { ...EQUID_INPUTS.equipment[tack], ...(fittings ? { fittings } : {}) },
  });
}

/** Mirrored across the spine: opposite in X, equal in Y and Z. */
function mirrored(
  left: readonly [number, number, number],
  right: readonly [number, number, number],
  label: string,
): void {
  assert.ok(left[0] > 0, `${label}: left on +X`);
  assertNear(left[0], -right[0], `${label} x`);
  assertNear(left[1], right[1], `${label} y`);
  assertNear(left[2], right[2], `${label} z`);
}

describe("a horse's tack", (): void => {
  test("preserves total mass, exposes each tack's contacts symmetrically, honours custom fittings, and fits a camel", (): void => {
    const fixture = openPartFixture({
      ...Object.fromEntries(ALL_TACKS.map((tack) => [tack, horsePart(tack)])),
      customSaddle: horsePart("saddle", {
        tree: { deck: 0.05, broad: 0.3, gripRise: 0.04 },
        stirrup: { depth: 0.07, height: 0.13 },
        reins: { rise: 0.2 },
        lead: { diameter: 0.012 },
      }),
      camelSaddle: AutoMovieArchetypeCamel.part({
        humps: [],
        tack: {
          ...EQUID_INPUTS.equipment.saddle,
          colors: { saddle: "#101010" },
        },
      }),
    });
    try {
      for (const tack of ALL_TACKS) {
        assertNear(fixture.weigh(tack).mass, EQUID_INPUTS.horse.mass, `${tack} mass`);
      }

      // Custom fittings raise pommel and reins over stock saddle.
      assertNear(
        fixture.port("customSaddle", "pommel").at[1] - fixture.port("customSaddle", "saddle").at[1],
        0.09,
        "custom pommel height",
      );
      assertNear(
        fixture.port("customSaddle", "leftRein").at[1] - fixture.port("saddle", "leftRein").at[1],
        0.05,
        "custom reins rise",
      );

      // Lead and hitch presence by tack family.
      for (const tack of [...RIDING, "pack", "bareback", "sidesaddle"] as const)
        assert.ok(fixture.sites(tack).includes("lead"), `${tack} has lead`);
      for (const tack of ["bare", "harness", "surcingle"] as const)
        assert.ok(!fixture.sites(tack).includes("lead"), `${tack} lacks lead`);
      for (const tack of ["harness", "both"] as const)
        assert.ok(fixture.sites(tack).includes("hitch"), `${tack} has hitch`);
      for (const tack of ["saddle", "double", "trick", "pack", "bareback", "sidesaddle", "surcingle", "bare"] as const)
        assert.ok(!fixture.sites(tack).includes("hitch"), `${tack} lacks hitch`);
      for (const id of ["seat", "lead", "leftRein", "rightRein", "pillion"])
        assert.ok(!fixture.sites("bare").includes(id), `bare lacks ${id}`);

      // Riding saddle tree, stirrups and trick holds.
      const pommel = fixture.port("saddle", "pommel").at;
      const cantle = fixture.port("saddle", "cantle").at;
      assertNear(pommel[0], 0, "pommel x");
      assertNear(cantle[0], 0, "cantle x");
      assertNear(pommel[1], cantle[1], "level tree");
      assertNear(pommel[2] - cantle[2], EQUID_INPUTS.equipment.saddle.saddle.seatSize, "tree length");
      mirrored(
        fixture.port("saddle", "leftStirrup").at,
        fixture.port("saddle", "rightStirrup").at,
        "stirrups",
      );
      assert.ok(fixture.port("saddle", "leftStirrup").at[1] < fixture.port("saddle", "seat").at[1]);
      assert.ok(["leftRein", "rightRein"].every((id) => fixture.sites("saddle").includes(id)));

      // Side saddle: near-side seat, single stirrup, fixed and leaping heads.
      assert.ok(fixture.port("sidesaddle", "seat").at[0] > 0, "side saddle near side");
      assert.ok(!fixture.sites("sidesaddle").includes("rightStirrup"), "no right stirrup");
      assert.ok(fixture.port("sidesaddle", "leftStirrup").at[0] > 0);
      assert.ok(fixture.port("sidesaddle", "fixedHead").at[0] > 0);
      assert.ok(fixture.port("sidesaddle", "leapingHead").at[1] < fixture.port("sidesaddle", "fixedHead").at[1]);

      // Vaulting surcingle: mirrored handles above pad and seat.
      mirrored(
        fixture.port("surcingle", "leftGrip").at,
        fixture.port("surcingle", "rightGrip").at,
        "surcingle handles",
      );
      assertNear(fixture.port("surcingle", "pad").at[0], 0, "surcingle pad x");
      assertNear(
        fixture.port("surcingle", "seat").at[1],
        fixture.port("surcingle", "pad").at[1],
        "seat on pad",
      );
      assert.ok(fixture.port("surcingle", "leftGrip").at[1] > fixture.port("surcingle", "pad").at[1]);

      // Double saddle pillion behind cantle.
      const pillion = fixture.port("double", "pillion").at;
      assertNear(pillion[0], 0, "pillion x");
      assert.ok(pillion[2] < fixture.port("double", "cantle").at[2], "pillion behind cantle");

      // Trick holds.
      const trickHolds = ["horn", "leftHandhold", "rightHandhold", "leftStrap", "rightStrap", "hippodrome"] as const;
      for (const id of trickHolds) {
        assert.ok(fixture.sites("trick").includes(id), `trick has ${id}`);
        assert.ok(!fixture.sites("saddle").includes(id), `saddle lacks ${id}`);
      }
      mirrored(
        fixture.port("trick", "leftHandhold").at,
        fixture.port("trick", "rightHandhold").at,
        "trick handholds",
      );
      mirrored(
        fixture.port("trick", "leftStrap").at,
        fixture.port("trick", "rightStrap").at,
        "trick straps",
      );
      assert.ok(fixture.port("trick", "horn").at[1] > fixture.port("trick", "pommel").at[1]);
      assert.ok(fixture.port("trick", "leftStrap").at[1] < fixture.port("trick", "seat").at[1]);

      // Pack loads mirrored with tie behind on spine.
      mirrored(
        fixture.port("pack", "leftLoad").at,
        fixture.port("pack", "rightLoad").at,
        "pack loads",
      );
      assertNear(fixture.port("pack", "tie").at[0], 0, "tie on spine");
      assert.ok(fixture.port("pack", "tie").at[2] < fixture.port("pack", "leftLoad").at[2]);

      // Camel saddle.
      for (const id of ["seat", "leftStirrup", "rightStirrup", "lead", "leadRing", "leftRein"])
        assert.ok(fixture.sites("camelSaddle").includes(id), `camel has ${id}`);
    } finally {
      fixture.close();
    }
  });
});
