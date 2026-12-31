import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartColorChange } from "../../../internal/test/parts/assertPartColorChange";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertMatterMass } from "../../../internal/test/parts/assertMatterMass";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeBarHospitality } from "./AutoMovieArchetypeBarHospitality";

const STREAM = { flow: 1e-5, speed: 0.4, falls: 0.1, color: "#5a3418" } as const;

test("stands a shaker, its cap and a tamper on the bar", () => {
  assertObjectPart(AutoMovieArchetypeBarHospitality.part(), { kg: 0.26, size: [0.09, 0.14 + 0.045 + 0.02, 0.09] });
  assertObjectPart(AutoMovieArchetypeBarHospitality.part({ kind: "shakerCap" }), { kg: 0.04, size: [0.044, 0.035, 0.044] });
  assertObjectPart(AutoMovieArchetypeBarHospitality.part({ kind: "tamper" }), { kg: 0.5, size: [0.058, 0.08, 0.058] });
});

test("stands an espresso machine with its tamper on top", () => {
  assertObjectPart(AutoMovieArchetypeBarHospitality.part({ kind: "espressoMachine", stream: STREAM }), {
    kg: 12,
    // The portafilter reaches one handle past the group, whose axis is 75 mm behind the front.
    size: [0.34, 0.42 + 0.08, 0.2 + 0.125 + 0.16],
    bare: ["steamWand", "brewButton"],
  });
  assertMatterMass(AutoMovieArchetypeBarHospitality.part({ kind: "espressoMachine", width: 0.34 }), 12);
  assertMatterMass(AutoMovieArchetypeBarHospitality.part({ kind: "tamper", tamperHeight: 0.08 }), 0.5);
});

test("closes a shaker with its cap", () =>
  readObjects(
    { shaker: AutoMovieArchetypeBarHospitality.part({ stream: STREAM }), cap: AutoMovieArchetypeBarHospitality.part({ kind: "shakerCap" }) },
    ({ site }) => {
      const [seat, capSeat] = [site("cap", "seat"), site("shaker", "capSeat")];
      assertTriple(capSeat.at, [0, 0.185, 0], "shoulder");
      assertTriple(seat.out, [0, -1, 0], "the rim meets it face to face");
      // The cap is higher than the neck, which stands in it.
      const mouth = site("shaker", "mouth", { pouring: 1 });
      assertTriple(mouth.at, [0, 0.205, 0], "mouth");
      assert.ok(mouth.at[1] - capSeat.at[1] < 0.035 - 0.001);
    },
  ));

test("turns the portafilter out of its group and lifts the wand to the front", () =>
  readObjects({ machine: AutoMovieArchetypeBarHospitality.part({ kind: "espressoMachine" }) }, ({ site, port }) => {
    const [head, under, spout]: readonly [number, number, number] = [0.42, 0.42 - 0.11, 0.2 - 0.075];
    const level: number = under - 0.03 - 0.5 * 0.65 * 0.035;
    const reach: number = 0.5 * (1.3 * 0.0375 + 0.16);
    assertTriple(site("machine", "portafilterGrip").at, [0, level, spout + reach], "locked");
    assertTriple(
      site("machine", "portafilterGrip", { portafilter: 45 }).at,
      [-reach * Math.SQRT1_2, level, spout + reach * Math.SQRT1_2],
      "free",
    );
    assertTriple(site("machine", "groupHead", { portafilter: 45 }).at, [0, under - 0.03, spout], "group");
    // What looks to the front on the hanging wand looks up once it is swung there.
    const wand = port("machine", "joint:steamWand", { steamWand: 60 });
    assertTriple(wand.at, [-0.119, under - 0.012, spout], "ball of the wand");
    assertTriple(wand.along, [0, Math.sqrt(0.75), 0.5], "swing of the wand");
    assertTriple(
      port("machine", "joint:brewButton", { brewButton: 0.004 }).at,
      [0, under + 0.055, 0.2 + 0.008 - 0.004],
      "pressed button",
    );
    assertTriple(
      site("machine", "tamper", { tamperLift: 0.08 }).at,
      [0, head + 0.08 + 0.02 + 0.03, 0],
      "lifted tamper",
    );
    assertTriple(site("machine", "cupTop").at, [0, 0.08, 0.2 - 0.09], "tray");
  }));

test("leaves the tamper off a machine that has none", () => {
  const { controls, sites } = AutoMovieArchetypeBarHospitality.part({ kind: "espressoMachine", tamper: false });
  assert.deepEqual(Object.keys(controls ?? {}), ["portafilter", "steamWand", "brewButton"]);
  assert.ok(!("tamper" in (sites ?? {})));
});

test("the widest station of a tamper fixes its grip even below the crown", () => {
  const params = {
    kind: "tamper", tamperDiameter: 0.06, tamperHeight: 0.1,
    build: { tamperFace: 0.2, tamperKnob: [[0, 0.5], [0.45, 0.8], [1, 0.3]] },
  } as const;
  const { site, affordance } = prepareArchetype(AutoMovieArchetypeBarHospitality.create({ ...params, mass: 0.5 }));
  assertNear(affordance("tamper").aperture!, 0.048, "widest point");
  assertNear(affordance("tamper").length!, 0.08, "wood above the face");
  assertNear(site("tamper").y, 0.06, "middle of knob");
  const tamper = AutoMovieArchetypeBarHospitality.part({ ...params, kg: 0.5 });
  readObjects({ tamper }, (fixture) => {
    assertTriple(fixture.site("tamper", "tamper").at, [0, 0.06, 0], "hold");
    assertNear(fixture.weigh("tamper").mass, 0.5, "weighed tamper");
  });
  readPartPieces(tamper, (extent) => {
    assertNear(extent("tamperKnob").x.size, 0.048, "knob");
    assertNear(extent("tamperFace").y.size, 0.02, "steel face");
  });
});

test.each([0.0008, 0.0015])("matches cap and shaker seats in %d m metal", (wallThickness) => {
  const shaker = AutoMovieArchetypeBarHospitality.part({ wallThickness });
  const cap = AutoMovieArchetypeBarHospitality.part({ kind: "shakerCap", wallThickness });
  readObjects({ shaker, cap }, ({ compiler, site }) => {
    const contacts = (id: string) => requireArchetypeFixture(compiler.model.product(
      { type: "reference", target: "part-model", id }, { type: "affordances" },
    ));
    const rim = contacts("shaker").find(({ id }) => id === "mouth")?.surface;
    assert.ok(rim?.type === "patch" && rim.outline.length > 0);
    for (const p of rim.outline)
      assertNear(Math.hypot(p.x, p.z), 0.021 - wallThickness, "open mouth");
    for (const [id, name] of [["shaker", "capSeat"], ["cap", "seat"]] as const) {
      const seat = contacts(id).find((entry) => entry.id === name)?.surface;
      assert.ok(seat?.type === "line" && seat.closed && seat.points.length > 0);
      assertNear(seat.radius!, wallThickness / 2, "sheet half thickness");
      for (const p of seat.points)
        assertNear(Math.hypot(p.x, p.z), 0.021 + wallThickness / 2, "mating circle");
    }
    const neck = site("shaker", "mouth").at[1] - site("shaker", "capSeat").at[1];
    assertNear(neck, 0.02, "neck above the cap seat");
    readPartPieces(cap, (extent) => assertNear(extent("top").y.low - neck,
      0.015 - wallThickness, "clearance above the neck"));
  });
});

test("a turned shoulder changes the steel below the same mouth and a shorter straight cap lowers the grip", () => {
  const full = AutoMovieArchetypeBarHospitality.part({ tinHeight: 0.15, build: { shoulderTurn: 0.25 } });
  const narrow = AutoMovieArchetypeBarHospitality.part({ tinHeight: 0.15, build: { shoulderTurn: 0.75 } });
  const cap = AutoMovieArchetypeBarHospitality.part({ kind: "shakerCap", capHeight: 0.04, build: { straight: 0.6, crown: 0.8 } });
  readObjects({ full, narrow, cap }, ({ site, weigh }) => {
    for (const id of ["full", "narrow"]) {
      assertTriple(site(id, "mouth").at, [0, 0.215, 0], "mouth");
      assertTriple(site(id, "capSeat").at, [0, 0.195, 0], "cap seat");
    }
    assert.ok(weigh("full").mass > weigh("narrow").mass);
    assertTriple(site("cap", "grip").at, [0, 0.012, 0], "middle of straight wall");
  });
  readPartPieces(cap, (extent) => assertNear(extent("top").x.size, 0.0352, "crown diameter"));
  assertPartColorChange((color) => AutoMovieArchetypeBarHospitality.part({ color }));
  assertPartColorChange((color) => AutoMovieArchetypeBarHospitality.part({ kind: "shakerCap", color }));
  assertPartColorChange((tamperKnob) => AutoMovieArchetypeBarHospitality.part({ kind: "tamper", colors: { tamperKnob } }));
});
