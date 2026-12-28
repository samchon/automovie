import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { portSites } from "../../internal/test/parts/portSites";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeDrumKit as Kit } from "./AutoMovieArchetypeDrumKit";

// From the ride's edge at -0.85 m it goes to the foot of the hi-hat's stand at 0.8084 m, and from
// the throne's rear foot at -0.7784 m to the crash's edge at 0.7 m. The crash's rod ends 60 mm
// over the cymbal's face.
test("stands the drum kit on its feet and moves each of its controls to both limits", () =>
  assertObjectPart(Kit.part(), { kg: 30, size: [1.6584, 1.21, 1.4784], tolerance: 2e-3 }));

test("weighs a drum kit of stated sizes by its matter", () =>
  readObjects({ kit: Kit.part({ snareDiameter: 14 * 0.0254 }) }, ({ weigh }) => {
    // The stated size is the reference one, so the matter has to give the reference mass.
    const { mass } = weigh("kit");
    assert.ok(Math.abs(mass - 30) <= 0.3, `${mass} kg`);
  }));

/** What a turn about `+X` makes of a height and a depth. */
const turned = (degrees: number, y: number, z: number): readonly [number, number] => {
  const angle: number = (degrees * Math.PI) / 180;
  return [y * Math.cos(angle) - z * Math.sin(angle), y * Math.sin(angle) + z * Math.cos(angle)];
};

test("swings the beater of the drum kit onto the batter head by its own pedal alone", () =>
  readObjects({ kit: Kit.part() }, ({ site }) => {
    const down = { kickPedal: 12 };
    // The axle is 97.79 mm high and a head's radius of 25.2 mm behind the skin. The pedal's 12
    // degrees hold the beater 42 degrees back.
    const [y, z] = turned(-42, 0.192786, 0.0252);
    const rest = site("kit", "beaterFace");
    assertTriple(rest.at, [0, 0.09779 + y, -0.0252 + z], "beater at rest");
    const struck = site("kit", "beaterFace", down);
    const skin = site("kit", "bassDrum", down);
    assertTriple(struck.at, [0, 0.290576, 0], "beater struck");
    assertTriple(struck.at, skin.at, "it meets the middle of the skin");
    assertTriple(struck.out, [0, 0, 1], "it faces the skin");
    assertTriple(skin.out, [0, 0, -1], "the skin faces the drummer");
    // The plate turns about its heel 319.2 mm behind the skin.
    const [plateY, plateZ] = turned(12, 0.007, 0.14);
    assertTriple(site("kit", "kickPlate").at, [0, 0.077, -0.1792], "plate at rest");
    assertTriple(site("kit", "kickPlate", down).at, [0, 0.07 + plateY, -0.3192 + plateZ], "plate");
    for (const name of ["hiHatPlate", "hiHat", "snare", "seat", "rideCymbal"])
      assertTriple(site("kit", name, down).at, site("kit", name).at, `${name} stays`);
  }));

test("shuts the hi-hat of the drum kit by the other pedal and leaves the beater", () =>
  readObjects({ kit: Kit.part() }, ({ site }) => {
    assertTriple(site("kit", "hiHat").at, [0.6, 0.8536, -0.3816], "hi-hat open");
    for (const [degrees, way] of [[12, 0.05], [6, 0.025]] as const)
      assertTriple(
        site("kit", "hiHat", { hiHatPedal: degrees }).at,
        [0.6, 0.8536 - way, -0.3816],
        `hi-hat at ${degrees} degrees`,
      );
    const down = { hiHatPedal: 12 };
    for (const name of ["beaterFace", "kickPlate", "crashCymbal"])
      assertTriple(site("kit", name, down).at, site("kit", name).at, `${name} stays`);
  }));

test("draws the hi-hat's gap and the pedals' way of the drum kit and refuses a gap in degrees", () => {
  const source = { type: "estimate", reason: "a stage of the test" } as const;
  const drawn = (unit: "m" | "degrees") =>
    A.use(
      portSites(Kit.part({ hiHatGap: { dimension: "gap" }, pedalTravel: { dimension: "press" } })),
      {
        draw: {
          family: "stage",
          units: { gap: unit, press: "degrees" },
          bands: {
            gap: AutoMovieArchetypeBand.value(unit, 0.04, source),
            press: AutoMovieArchetypeBand.value("degrees", 16, source),
          },
        },
      },
    );
  readPart(drawn("m"), (kit) => {
    kit.shifts("site:hiHat", { hiHatPedal: 16 }, [0, -0.04, 0]);
    kit.shifts("site:hiHat", { hiHatPedal: 4 }, [0, -0.01, 0]);
    kit.shifts("site:hiHat", { kickPedal: 16 }, [0, 0, 0]);
    const struck = kit.port("site:beaterFace", { kickPedal: 16 });
    assertTriple(struck.at, [0, 0.290576, 0], "beater struck");
    kit.refuses({ hiHatPedal: 16.1 }, { kickPedal: 16.1 });
  });
  refusePart(drawn("degrees"), /unit m, received degrees/);
});

test("tips each hung cymbal of the drum kit on its own felt", () =>
  readObjects({ kit: Kit.part() }, ({ site }) => {
    // A stick strikes 155 mm before the middle, on a bow of 5 mm over the felt.
    for (const [name, other, control, x, face, z] of [
      ["rideCymbal", "crashCymbal", "rideTilt", -0.6, 1, 0.12],
      ["crashCymbal", "rideCymbal", "crashTilt", 0.48, 1.15, 0.45],
    ] as const) {
      assertTriple(site("kit", name).at, [x, face + 0.005, z - 0.155], `${name} level`);
      for (const tip of [5, -5]) {
        const [up, ahead] = turned(-tip, 0.005, -0.155);
        assertTriple(
          site("kit", name, { [control]: tip }).at,
          [x, face + up, z + ahead],
          `${name} at ${tip}`,
        );
        assertTriple(
          site("kit", other, { [control]: tip }).at,
          site("kit", other).at,
          `${other} stays`,
        );
      }
    }
  }));
