import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { turnedAbout } from "../../../internal/test/archetypes/turnedAbout";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypePram } from "./AutoMovieArchetypePram";

/** The published sizes in metres: 36.6, 23.6 and 41.3 in over wheels of 8.5 and 12 in. */
const [LENGTH, WIDTH, HANDLE, FRONT, REAR] = [0.92964, 0.59944, 1.04902, 0.10795, 0.1524];

/** Half of the bed, between the push bar's reach of 0.3 m and the front wheels. */
const HALF: number = 0.5 * (LENGTH - 0.3 - FRONT - 0.015);

/** The middle of a wheel of 30 mm at the outside. */
const TRACK: number = 0.5 * (WIDTH - 0.03);

test("carries a bassinet on four wheels at its published size", (): void =>
  readPart(AutoMovieArchetypePram.part(), (pram) => {
    assert.deepEqual(pram.sites(), ["axleStep", "bassinet", "grip"]);
    pram.spans([-0.5 * WIDTH, 0, -HALF - 0.315], [0.5 * WIDTH, HANDLE + 0.015, HALF + FRONT]);
    pram.stands("grip", [0, HANDLE, -HALF - 0.3], [0, 1, 0]);
    // The floor of 30 mm lies 0.15 m over the rear wheels.
    pram.stands("bassinet", [0, 2 * REAR + 0.18, 0], [0, 1, 0]);
    // A quarter of the push bar's length from the middle, on the axle of 30 mm.
    pram.stands("axleStep", [0.25 * (WIDTH - 0.1), REAR + 0.015, -HALF], [0, 1, 0]);
    // The middle of the published 22.9 to 27.8 lb.
    assert.ok(Math.abs(pram.weigh().mass - 25.35 * 0.45359237) <= 1e-6);
  }));

test("rolls each wheel of a pram and trails the front ones behind their pins", (): void =>
  readPart(AutoMovieArchetypePram.part(), (pram) => {
    for (const [side, sign] of [["Left", 1], ["Right", -1]] as const) {
      for (const [end, radius, at] of [["front", FRONT, HALF], ["back", REAR, -HALF]] as const) {
        const spin = `${end}${side}Spin`;
        pram.stands(`${spin}Mark`, [sign * TRACK, radius, at + radius]);
        pram.shifts(`${spin}Mark`, { [spin]: 90 }, [0, -radius, -radius]);
        pram.shifts(`${spin}Mark`, { [spin]: 540 }, [0, 0, -2 * radius]);
      }
      // The pin stands 30 mm ahead of the axle, and a half turn brings the wheel before it.
      const swivel = `front${side}Swivel`;
      const ahead: number = FRONT - 0.03;
      pram.shifts(`front${side}SpinMark`, { [swivel]: 90 }, [ahead, 0, -ahead]);
      pram.shifts(`front${side}SpinMark`, { [swivel]: 540 }, [0, 0, -2 * ahead]);
      pram.shifts(`back${side}SpinMark`, { [swivel]: 90 }, [0, 0, 0]);
    }
  }));

test("stands an old pram's front wheels on one axle", (): void =>
  readPart(AutoMovieArchetypePram.part({ frontWheels: "fixed" }), (pram) => {
    pram.stands("frontLeftSpinMark", [TRACK, FRONT, HALF + FRONT]);
    pram.omits("frontLeftSwivel", "frontRightSwivel");
  }));

test("folds a pram's hood forward to the end of its bed", (): void =>
  readPart(AutoMovieArchetypePram.part({ hood: { radius: 0.3, cover: 120 } }), (pram) => {
    // The lip lies inside the two gores before it, each by twice the cloth of 4 mm.
    const place = (degrees: number): readonly [number, number, number] => {
      const angle: number = (degrees * Math.PI) / 180;
      return [
        0,
        2 * REAR + 0.4 + 0.284 * Math.sin(angle),
        HALF - 0.3 + 0.284 * Math.cos(angle),
      ];
    };
    const [open, folded] = [place(120), place(40)];
    pram.stands("hoodEdge", open, [0, 1, 0]);
    pram.shifts("hoodEdge", { hood: 80 }, [0, folded[1] - open[1], folded[2] - open[2]]);
    assert.ok(Math.abs(pram.follows("hoodFold", "hood", 80) - 40) <= 1e-9);
    pram.refuses({ hood: 81 }, { hood: -1 });
  }));

test("holds a pram's rear wheels by the pressed pedal of its brake", (): void =>
  readPart(
    AutoMovieArchetypePram.part({ brake: { travel: 20, pedalLength: 0.09, pedalWidth: 0.1 } }),
    (pram) => {
      const pedal = [0, REAR + 0.006, -HALF - 0.06] as const;
      assert.deepEqual(pram.sites(), ["axleStep", "bassinet", "brakePedal", "grip"]);
      pram.stands("brakePedal", pedal, [0, 1, 0]);
      const down = turnedAbout(pedal, [0, REAR, -HALF], [-1, 0, 0], 20);
      assert.ok(down[1] < 0);
      pram.shifts("brakePedal", { brake: 20 }, down);
      for (const spin of ["backLeftSpin", "backRightSpin"])
        pram.locks({ brake: 20 }, { brake: 20, [spin]: 10 });
      // From half of its travel on it holds, and a front wheel rolls all the while.
      pram.port("base", { brake: 9, backLeftSpin: 10 });
      pram.port("base", { brake: 20, frontLeftSpin: 10 });
      pram.refuses({ brake: 21 }, { brake: -1 });
    },
  ));

test("makes a pram to its author's own sizes", (): void =>
  readPart(
    AutoMovieArchetypePart.use(AutoMovieArchetypePram.part({ handleHeight: { dimension: "handle" }, wheelWidth: 0.04, mass: 9 }), {
      draw: { family: "pram", units: { handle: "m" }, fixed: { handle: 0.95 } },
    }),
    (pram) => {
      pram.stands("grip", [0, 0.95, -HALF - 0.3], [0, 1, 0]);
      pram.stands("backRightSpinMark", [-0.5 * (WIDTH - 0.04), REAR, REAR - HALF]);
      assert.ok(Math.abs(pram.weigh().mass - 9) <= 1e-6);
    },
  ));

test("refuses a pram whose push bar leaves no length for the bed", (): void =>
  refusePart(AutoMovieArchetypePram.part({ reach: 0.9 }), /positive/));
