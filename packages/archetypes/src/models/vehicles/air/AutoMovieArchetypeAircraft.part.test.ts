import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../../internal/test/archetypes/IPartFixture";
import { assertPartPlay } from "../../../internal/test/archetypes/assertPartPlay";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { shiftPartPort } from "../../../internal/test/archetypes/shiftPartPort";
import { AutoMovieArchetypeAircraft } from "./AutoMovieArchetypeAircraft";

/** The published 172S: 8.28 m long, 11 m across, 2.72 m high, with a wing of 174 sq ft. */
const CHORD: number = (174 * 0.3048 * 0.3048) / 11;

const sine = (degrees: number): number => Math.sin((degrees * Math.PI) / 180);
const cosine = (degrees: number): number => Math.cos((degrees * Math.PI) / 180);

const flying = (read: (fixture: IPartFixture) => void): void => {
  const fixture: IPartFixture = openPartFixture({ aircraft: AutoMovieArchetypeAircraft.part() });
  try {
    read(fixture);
  } finally {
    fixture.close();
  }
};

test("stands an aircraft on its three wheels at its published size", (): void =>
  flying((fixture) => {
    const { min, max } = fixture.extent("aircraft");
    // The spinner's tip stands 0.3 of the length ahead of the main axle.
    assertTriple([min.x, min.y, min.z], [-5.5, 0, 0.3 * 8.28 - 8.28], "least");
    assertTriple([max.x, max.y, max.z], [5.5, 2.72, 0.3 * 8.28], "most");
    // Halfway from the empty to the greatest takeoff mass.
    assert.ok(Math.abs(fixture.weigh("aircraft").mass - 950.5) <= 1e-6);
    // The nose wheel stands the published wheelbase of 65 in ahead of the main axle.
    assertTriple(
      fixture.port("aircraft", "noseWheelMark").at,
      [0, 0.18, 65 * 0.0254 + 0.18],
      "nose wheel",
    );
  }));

test("moves each flight surface of an aircraft from its cabin control", (): void =>
  flying((fixture) => {
    const check = (
      port: string,
      control: string,
      value: number,
      expected: IPartFixture.Triple,
    ): void =>
      assertTriple(
        shiftPartPort(fixture, "aircraft", port, { [control]: value }),
        expected,
        `${port} at ${control} ${value}`,
      );
    // Pulling the column 0.15 m raises the elevator 28 degrees, pushing it 0.12 m lowers it 23.
    const elevator: number = 0.4 * 0.13 * 8.28;
    for (const [column, turn] of [
      [0.15, 28],
      [-0.12, -23],
    ] as const)
      check("elevatorEdge", "leftColumn", column, [
        0,
        elevator * sine(turn),
        elevator * (1 - cosine(turn)),
      ]);
    // A yoke turned to the left raises the left aileron as it lowers the right one.
    const aileron: number = 0.2 * CHORD;
    for (const [yoke, turn] of [
      [90, 18],
      [-90, -18],
    ] as const) {
      const back: number = aileron * (1 - cosine(turn));
      const rise: number = aileron * sine(turn);
      check("leftAileronEdge", "leftYoke", yoke, [0, rise, back]);
      check("rightAileronEdge", "leftYoke", yoke, [0, -rise, back]);
    }
    // The left pedal swings the rudder's edge and the nose wheel to the left.
    const rudder: number = 0.6 * 0.07 * 8.28;
    for (const [pedal, side] of [
      [0.07, 1],
      [-0.07, -1],
    ] as const) {
      check("rudderEdge", "leftPedal", pedal, [
        side * rudder * sine(17),
        0,
        rudder * (1 - cosine(17)),
      ]);
      check("noseWheelMark", "leftPedal", pedal, [
        side * 0.18 * sine(10),
        0,
        0.18 * (cosine(10) - 1),
      ]);
    }
    // The flap lever lowers both flaps by 30 degrees.
    const flap: number = 0.25 * CHORD;
    for (const side of ["left", "right"])
      check(`${side}FlapEdge`, "flapLever", 45, [
        0,
        -flap * sine(30),
        flap * (1 - cosine(30)),
      ]);
  }));

test("carries both seats' controls together", (): void =>
  flying((fixture) => {
    const check = (
      port: string,
      control: string,
      value: number,
      expected: IPartFixture.Triple,
    ): void =>
      assertTriple(
        shiftPartPort(fixture, "aircraft", port, { [control]: value }),
        expected,
        `${port} at ${control} ${value}`,
      );
    for (const side of ["left", "right"]) {
      check(`${side}YokeLeftGrip`, "leftColumn", 0.15, [0, 0, -0.15]);
      // The left horn's middle goes from 0.15 m out and 0.03 m over the shaft to 0.03 m out
      // and 0.15 m under it.
      check(`${side}YokeLeftGrip`, "leftYoke", 90, [-0.12, -0.18, 0]);
      check(`${side}SeatLeftPedal`, "leftPedal", 0.07, [0, 0, 0.07]);
      check(`${side}SeatRightPedal`, "leftPedal", 0.07, [0, 0, -0.07]);
    }
    check("throttleKnob", "throttle", 0.07, [0, 0, 0.07]);
  }));

test("swings each aircraft door out about its front edge", (): void =>
  flying((fixture) => {
    // From the hinge the grip stands 0.015 m out and 0.655 m behind.
    for (const [side, sign] of [
      ["left", 1],
      ["right", -1],
    ] as const) {
      const state = { [`${side}Door`]: 70 };
      const grip: string = `${side}DoorGrip`;
      assertTriple(fixture.port("aircraft", grip).out, [sign, 0, 0], grip);
      assertTriple(
        shiftPartPort(fixture, "aircraft", grip, state),
        [
          sign * (0.015 * cosine(70) + 0.655 * sine(70) - 0.015),
          0,
          0.655 - 0.655 * cosine(70) + 0.015 * sine(70),
        ],
        `${grip} open`,
      );
      assertTriple(
        fixture.port("aircraft", grip, state).out,
        [sign * cosine(70), 0, sine(70)],
        `${grip} faces ahead`,
      );
    }
  }));

test("refuses an aircraft control beyond its stop or led by another", (): void =>
  flying((fixture) => {
    for (const [control, value] of [
      ["leftDoor", 71],
      ["leftDoor", -1],
      ["leftColumn", 0.16],
      ["leftYoke", -91],
      ["throttle", 0.08],
      ["elevator", 5],
      ["rightYoke", 5],
    ] as const)
      assert.throws(
        () => fixture.port("aircraft", "base", { [control]: value }),
        `${control} ${value}`,
      );
  }));

test("poses a detailed aircraft as the plain one", (): void => {
  const part = AutoMovieArchetypeAircraft.part({
    drawings: {
      "propeller-blades": {
        type: "bevel",
        width: 0.12,
        height: 1.93,
        depth: 0.03,
        inset: 0.01,
      },
    },
  });
  const fixture: IPartFixture = openPartFixture({
    low: { part, detail: "low" },
    high: { part, detail: "high" },
  });
  try {
    const state = { propeller: 50 };
    assert.deepEqual(
      fixture.port("high", "propellerTip", state),
      fixture.port("low", "propellerTip", state),
    );
    assert.deepEqual(fixture.weigh("high"), fixture.weigh("low"));
  } finally {
    fixture.close();
  }
});

test("holds a shut aircraft door until its handle is pulled", () =>
  assertPartPlay.catchAtRest(AutoMovieArchetypeAircraft.part(), "leftDoor", 40, "leftDoorRelease"));
