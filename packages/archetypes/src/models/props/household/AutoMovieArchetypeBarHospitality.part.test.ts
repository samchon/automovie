import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertMatterMass } from "../../../internal/test/parts/assertMatterMass";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeBarHospitality as Bar } from "./AutoMovieArchetypeBarHospitality";

const STREAM = { flow: 1e-5, speed: 0.4, falls: 0.1, color: "#5a3418" } as const;

test("stands a shaker, its cap and a tamper on the bar", () => {
  assertObjectPart(Bar.part(), { kg: 0.26, size: [0.09, 0.14 + 0.045 + 0.02, 0.09] });
  assertObjectPart(Bar.part({ kind: "shakerCap" }), { kg: 0.04, size: [0.044, 0.035, 0.044] });
  assertObjectPart(Bar.part({ kind: "tamper" }), { kg: 0.5, size: [0.058, 0.08, 0.058] });
});

test("stands an espresso machine with its tamper on top", () => {
  assertObjectPart(Bar.part({ kind: "espressoMachine", stream: STREAM }), {
    kg: 12,
    // The portafilter reaches one handle past the group, whose axis is 75 mm behind the front.
    size: [0.34, 0.42 + 0.08, 0.2 + 0.125 + 0.16],
    bare: ["steamWand", "brewButton"],
  });
  assertMatterMass(Bar.part({ kind: "espressoMachine", width: 0.34 }), 12);
  assertMatterMass(Bar.part({ kind: "tamper", tamperHeight: 0.08 }), 0.5);
});

test("closes a shaker with its cap", () =>
  readObjects(
    { shaker: Bar.part({ stream: STREAM }), cap: Bar.part({ kind: "shakerCap" }) },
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
  readObjects({ machine: Bar.part({ kind: "espressoMachine" }) }, ({ site, port }) => {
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
  const { controls, sites } = Bar.part({ kind: "espressoMachine", tamper: false });
  assert.deepEqual(Object.keys(controls ?? {}), ["portafilter", "steamWand", "brewButton"]);
  assert.ok(!("tamper" in (sites ?? {})));
});
