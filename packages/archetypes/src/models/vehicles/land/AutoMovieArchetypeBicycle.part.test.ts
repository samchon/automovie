import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../../internal/test/archetypes/IPartFixture";
import { assertPartPlay } from "../../../internal/test/archetypes/assertPartPlay";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { turnedAbout } from "../../../internal/test/archetypes/turnedAbout";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeBicycle as Bicycle } from "./AutoMovieArchetypeBicycle";

/** Half of the published wheel of 687 mm. */
const RADIUS: number = 0.3435;

/** The front end of the saddle's top, 0.71 m up a seat tube of 73 degrees. */
const NOSE = {
  y: 0.275 + 0.71 * Math.sin(radians(73)),
  z: 0.135 - 0.71 * Math.cos(radians(73)),
} as const;

const SITES: readonly string[] = ["leftGrip", "leftPedal", "rightGrip", "rightPedal", "seat"];

function radians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

test("seats a rider on a bicycle by its saddle, grips and pedals", (): void =>
  readPart(Bicycle.part(), (bicycle) => {
    assert.deepEqual(bicycle.sites(), SITES);
    bicycle.stands("seat", [0, NOSE.y, NOSE.z], [0, 1, 0]);
    // The middle of a grip of 120 mm at the end of a bar of 420 mm, 0.52 m before the saddle.
    bicycle.stands("leftGrip", [0.15, NOSE.y, NOSE.z + 0.52], [0, 1, 0]);
    bicycle.stands("rightGrip", [-0.15, NOSE.y, NOSE.z + 0.52], [0, 1, 0]);
    bicycle.stands("leftPedal", [0.125, 0.275 + 0.1725, 0], [0, 1, 0]);
    bicycle.stands("rightPedal", [-0.125, 0.275 - 0.1725, 0], [0, 1, 0]);
    assert.ok(Math.abs(bicycle.weigh().mass - 11) <= 1e-6);
  }));

test("keeps a bicycle's pedals level as the crank turns", (): void =>
  readPart(Bicycle.part(), (bicycle) => {
    for (const turn of [90, 180, 450]) {
      const [rise, run] = [
        0.1725 * (Math.cos(radians(turn)) - 1),
        0.1725 * Math.sin(radians(turn)),
      ];
      bicycle.shifts("leftPedal", { crank: turn }, [0, rise, run]);
      bicycle.shifts("rightPedal", { crank: turn }, [0, -rise, -run]);
      const { out } = bicycle.port("leftPedal", { crank: turn });
      assert.ok(Math.abs(out[1] - 1) <= 1e-9, `${turn} tips the pedal`);
    }
    assert.ok(Math.abs(bicycle.follows("leftSpindle", "crank", 90) + 90) <= 1e-9);
    assert.ok(Math.abs(bicycle.follows("rightSpindle", "crank", 90) + 90) <= 1e-9);
  }));

test("stands a bicycle on two wheels that roll forward", (): void =>
  readPart(Bicycle.part(), (bicycle) => {
    // The rear axle lies a chainstay of 420 mm from the bracket, 68.5 mm over it.
    const rear: number = -Math.sqrt(0.42 ** 2 - 0.0685 ** 2);
    bicycle.stands("rearSpinMark", [0, RADIUS, rear + RADIUS]);
    for (const spin of ["frontSpin", "rearSpin"]) {
      bicycle.shifts(`${spin}Mark`, { [spin]: 90 }, [0, -RADIUS, -RADIUS]);
      bicycle.shifts(`${spin}Mark`, { [spin]: 540 }, [0, 0, -2 * RADIUS]);
    }
  }));

test("steers a bicycle's fork, wheel and bar about one raked axis", (): void =>
  readPart(Bicycle.part(), (bicycle) => {
    // The stem of 100 mm rises 6 degrees less than square to the axis.
    const climb: number = radians(90 - 72.5 - 6);
    const stem: IPartFixture.Triple = [
      0,
      NOSE.y - 0.1 * Math.sin(climb),
      NOSE.z + 0.52 - 0.1 * Math.cos(climb),
    ];
    const axis: IPartFixture.Triple = [0, Math.sin(radians(72.5)), -Math.cos(radians(72.5))];
    const mark: IPartFixture.Triple = bicycle.port("frontSpinMark").at;
    // The axle stands 47.5 mm ahead of the axis, square to it.
    const offset: number =
      (mark[2] - RADIUS - stem[2]) * axis[1] - (mark[1] - stem[1]) * axis[2];
    assert.ok(Math.abs(mark[1] - RADIUS) <= 1e-9);
    assert.ok(Math.abs(offset - 0.0475) <= 1e-9, `offset ${offset}`);
    for (const port of ["leftGrip", "rightGrip", "frontSpinMark"])
      for (const turn of [-70, 70])
        bicycle.shifts(
          port,
          { steering: turn },
          turnedAbout(bicycle.port(port).at, stem, axis, turn),
        );
    // To the left with a positive turn.
    assert.ok(bicycle.port("frontSpinMark", { steering: 70 }).at[0] > 0.3);
    bicycle.shifts("rearSpinMark", { steering: 70 }, [0, 0, 0]);
    bicycle.refuses({ steering: 71 }, { steering: -71 });
  }));

test("drives a bicycle's rear wheel by the crank and lets it run on", () => {
  const bicycle = Bicycle.part({ gears: [{ chainring: 34, sprocket: 17 }] });
  // Stop both together before the wheel turns on its own. Otherwise their
  // independent cubic curves put the wheel behind the crank before the stop.
  assertPartPlay(bicycle, [
    { crank: 0, rearSpin: 0 },
    { crank: 60, rearSpin: 120 },
    { crank: 60, rearSpin: 170 },
  ], undefined, { 1: { crank: 0, rearSpin: 0 } });
});

test("refuses a stationary rear wheel when the crank drives forward", () => {
  const bicycle = Bicycle.part({ gears: [{ chainring: 34, sprocket: 17 }] });
  assertPartPlay(bicycle, [{ crank: 0, rearSpin: 0 }, { crank: 60, rearSpin: 0 }], "freewheel0");
});

test("offers a bicycle's gears as places of one control", (): void => {
  const gears: readonly Bicycle.IGear[] = [
    { chainring: 34, sprocket: 17 },
    { chainring: 50, sprocket: 10 },
  ];
  readPart(Bicycle.part({ gears }), (bicycle) => {
    for (const gear of [0, 1]) bicycle.shifts("seat", { gear }, [0, 0, 0]);
    bicycle.refuses({ gear: 2 }, { gear: -1 });
  });
  readPart(Bicycle.part(), (bicycle) => bicycle.omits("gear"));
});

test("fits a bicycle to its rider by drawn and stated sizes", (): void =>
  readPart(
    A.use(Bicycle.part({ saddleHeight: { dimension: "saddle" }, crank: 0.165, mass: 8 }), {
      draw: { family: "bicycle", units: { saddle: "m" }, fixed: { saddle: 0.8 } },
    }),
    (bicycle) => {
      const [y, z] = [
        0.275 + 0.8 * Math.sin(radians(73)),
        0.135 - 0.8 * Math.cos(radians(73)),
      ];
      bicycle.stands("seat", [0, y, z], [0, 1, 0]);
      bicycle.stands("leftGrip", [0.15, y, z + 0.52], [0, 1, 0]);
      bicycle.stands("leftPedal", [0.125, 0.44, 0], [0, 1, 0]);
      assert.ok(Math.abs(bicycle.weigh().mass - 8) <= 1e-6);
    },
  ));

test("refuses a bicycle whose steering lock is a length", (): void =>
  refusePart(
    A.use(Bicycle.part({ steeringLock: { dimension: "lock" } }), {
      draw: { family: "bicycle", units: { lock: "m" }, fixed: { lock: 0.5 } },
    }),
    /unit|degree/i,
  ));

test("refuses a bicycle whose saddle has no length", (): void =>
  refusePart(Bicycle.part({ saddleLength: 0 }), /positive|volume|flat|degenerate/i));

test("carries closed-course chain links around the chainring and sprocket", (): void => {
  const fixture: IPartFixture = openPartFixture({ bike: Bicycle.part() });
  try {
    const scene = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "bike" },
        { type: "scene" },
      ),
    );
    const links = scene.parts.filter((p) => p.id.startsWith("chain:link["));
    assert.ok(links.length >= 50, `expected >= 50 closed-course chain links, got ${links.length}`);
  } finally {
    fixture.close();
  }
});
