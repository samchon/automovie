import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { portSites } from "../../internal/test/parts/portSites";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeDraw } from "../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeDrumKit } from "./AutoMovieArchetypeDrumKit";

// From the ride's edge at -0.85 m it goes to the foot of the hi-hat's stand at 0.8084 m, and from
// the throne's rear foot at -0.7784 m to the crash's edge at 0.7 m. The crash's rod ends 60 mm
// over the cymbal's face.
test("stands the drum kit on its feet and moves each of its controls to both limits", () =>
  assertObjectPart(AutoMovieArchetypeDrumKit.part(), { kg: 30, size: [1.6584, 1.21, 1.4784], tolerance: 2e-3 }));

test("places the floor tom feet by their bearings and takes both spurs from the bass shell", () => {
  const kit = AutoMovieArchetypeDrumKit.part({
    bassDiameter: 0.54, bassDepth: 0.4, standDiameter: 0.02,
    floorTomSide: 0.45, floorTomBack: 0.3, floorTomDiameter: 0.4,
    build: { headings: { ...AutoMovieArchetypeDrumKit.BUILD.headings, floorTom: [0, 120, 240] } },
  });
  readObjects({ kit }, ({ compiler }) => {
    const model = { type: "reference", target: "part-model", id: "kit" } as const;
    const scene = requireArchetypeFixture(compiler.model.product(model, { type: "scene" }));
    const reader = requireArchetypeFixture(compiler.model.prepare(model, { tables: ["extent"], sites: [] }));
    const centre = (name: string) => {
      const parts = scene.parts.filter(({ id }) => id.includes(name)).map(({ id }) => id);
      assert.ok(parts.length, name);
      const mid = (axis: "x" | "y" | "z") => {
        const { low, high } = archetypeExtent(reader, axis, parts);
        return (low + high) / 2;
      };
      return [mid("x"), mid("y"), mid("z")] as const;
    };
    // The feet stand one tube radius beyond 52% of the shell diameter.
    for (const [i, angle] of [0, 2 * Math.PI / 3, 4 * Math.PI / 3].entries())
      assertTriple(centre(`tomFloorFoot${i}`), [
        -0.45 + 0.218 * Math.sin(angle), 0.01, -0.3 + 0.218 * Math.cos(angle),
      ], `floor tom foot ${i}`);
    // Recover the far end from each straight spur's centre and the centre of its foot.
    for (const [side, sign] of [["Left", 1], ["Right", -1]] as const) {
      const [x, y, z] = centre(`spur${side}`);
      const [u, v, w] = centre(`spurFoot${side}`);
      const diagonal = 0.27 / Math.sqrt(2);
      assertTriple([2 * x - u, 2 * y - v, 2 * z - w], [
        sign * diagonal, 0.54 * 0.52 - diagonal, 0.32,
      ], `${side} spur`);
    }
  });
});

test("weighs a drum kit of stated sizes by its matter", () =>
  readObjects({ kit: AutoMovieArchetypeDrumKit.part({ snareDiameter: 14 * 0.0254 }) }, ({ weigh }) => {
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
  readObjects({ kit: AutoMovieArchetypeDrumKit.part() }, ({ site }) => {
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
  readObjects({ kit: AutoMovieArchetypeDrumKit.part() }, ({ site }) => {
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
    AutoMovieArchetypePart.use(
      portSites(AutoMovieArchetypeDrumKit.part({ hiHatGap: { dimension: "gap" }, pedalTravel: { dimension: "press" } })),
      {
        draw: {
          family: "stage",
          units: { gap: unit, press: "degrees" },
          bands: {
            gap: AutoMovieArchetypeDraw.value(unit, 0.04, source),
            press: AutoMovieArchetypeDraw.value("degrees", 16, source),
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

test("releases both hung cymbals with the felt spring, damping and friction", () => {
  const rig = AutoMovieArchetypeDrumKit.part().rig;
  assert.deepEqual(rig?.loose, [{
    type: "joints", id: "hungCymbals", joints: ["rideTilt", "crashTilt"],
  }]);
  const felt = AutoMovieArchetypeDrumKit.BUILD.cymbal.felt;
  assert.deepEqual(rig?.coordinates, [
    { coordinate: { of: "rideTilt" }, ...felt },
    { coordinate: { of: "crashTilt" }, ...felt },
  ]);
});

test("tips each hung cymbal of the drum kit on its own felt", () =>
  readObjects({ kit: AutoMovieArchetypeDrumKit.part() }, ({ site }) => {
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

test("places the drum kit's throne and two cymbals on the stated stands", () => {
  const kit = AutoMovieArchetypeDrumKit.part({
    kg: 32, throneHeight: 0.55, throneBack: 0.8, throneDiameter: 0.37,
    rideFront: 0.42, rideSide: 0.53, rideHeight: 1.08,
    crashFront: 0.31, crashSide: 0.46, crashHeight: 1.17,
    cymbalDiameter: 0.48, standDiameter: 0.028, standSpread: 0.32,
  });
  readObjects({ kit }, ({ compiler, weigh, site }) => {
    assertTriple(site("kit", "seat").at, [0, 0.55, -0.8], "throne");
    assertTriple(site("kit", "rideCymbal").at, [-0.53, 1.0848, 0.2712], "ride bow");
    assertTriple(site("kit", "crashCymbal").at, [0.46, 1.1748, 0.1612], "crash bow");
    const model = { type: "reference", target: "part-model", id: "kit" } as const;
    const scene = requireArchetypeFixture(compiler.model.product(model, { type: "scene" }));
    const reader = requireArchetypeFixture(compiler.model.prepare(model, { tables: ["extent"], sites: [] }));
    const feet = scene.parts.filter(({ id }) => id.includes("rideCymbalStandFoot0")).map(({ id }) => id);
    assert.ok(feet.length, "the forward foot of the ride");
    const z = archetypeExtent(reader, "z", feet);
    assertTriple([z.low, z.high, archetypeExtent(reader, "y", feet).low], [
      0.7302, 0.7498, 0,
    ], "the forward foot reaches 320 mm and has a 9.8 mm radius");
    assert.ok(Math.abs(weigh("kit").mass - 32) <= 1e-6);
  });
});
