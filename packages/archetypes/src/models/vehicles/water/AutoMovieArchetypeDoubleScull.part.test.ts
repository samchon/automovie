import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeDoubleScull } from "./AutoMovieArchetypeDoubleScull";

const TILT: number = (37 * Math.PI) / 180;

/** Each rower's place and the seat of it at the catch, metres along the shell. */
const STATIONS = [["bow", 0.83], ["stroke", -0.96]] as const;

/**
 * The rest of each scull: its side, the height of its lock and the sine of its slope. The left one
 * rises 31 mm over the 795 mm from its lock to the middle of the boat.
 */
const SCULLS = [
  ["Left", -1, 0.34, 0.031 / Math.hypot(0.031, 0.795)],
  ["Right", 1, 0.325, 0],
] as const;

test("seats two rowers of a double scull facing aft with their feet up the plates", (): void =>
  readPart(AutoMovieArchetypeDoubleScull.part(), (scull) => {
    assert.equal(scull.sites().length, 2 * 7);
    for (const [station, at] of STATIONS) {
      scull.stands(`${station}Seat`, [0, 0.16, at - 0.12], [0, 1, 0]);
      assertTriple(scull.port(`${station}Seat`).along, [-1, 0, 0], `${station} faces aft`);
      for (const [side, sign] of SCULLS)
        scull.stands(
          `${station}${side}Foot`,
          [
            sign * 0.067,
            0.13 * Math.sin(TILT) - 0.02,
            at - 0.36 - 0.13 * Math.cos(TILT),
          ],
          [0, Math.cos(TILT), Math.sin(TILT)],
        );
    }
  }));

test("rests the left handle of a double scull over the right one", (): void =>
  readPart(AutoMovieArchetypeDoubleScull.part(), (scull) => {
    for (const [station, at] of STATIONS)
      for (const [side, sign, lock, slope] of SCULLS) {
        const level: number = Math.sqrt(1 - slope ** 2);
        const place = (out: number): readonly [number, number, number] => [
          sign * (0.795 + out * level),
          lock - out * slope,
          at - 0.035,
        ];
        scull.stands(`${station}${side}Grip`, place(0.0575 - 0.88));
        scull.stands(`${station}${side}Tip`, place(2.02), [sign * level, -slope, 0]);
      }
    // Where they cross amidships, the left one passes 46 mm higher.
    const [left, right] = [scull.port("bowLeftGrip"), scull.port("bowRightGrip")];
    const over: number = left.at[1] - (left.at[0] / left.out[1]) * -left.out[0] - right.at[1];
    assert.ok(Math.abs(over - 0.046) <= 1e-9, `${over}`);
  }));

test("slides each seat of a double scull toward the bow by itself", (): void =>
  readPart(AutoMovieArchetypeDoubleScull.part(), (scull) => {
    for (const [station, other] of [["bow", "stroke"], ["stroke", "bow"]] as const) {
      scull.shifts(`${station}Seat`, { [`${station}Slide`]: 0.48 }, [0, 0, 0.48]);
      scull.shifts(`${other}Seat`, { [`${station}Slide`]: 0.48 }, [0, 0, 0]);
      scull.shifts(`${station}LeftFoot`, { [`${station}Slide`]: 0.48 }, [0, 0, 0]);
      scull.refuses({ [`${station}Slide`]: 0.49 }, { [`${station}Slide`]: -0.01 });
    }
  }));

test("sweeps, dips and feathers each scull by itself", (): void =>
  readPart(AutoMovieArchetypeDoubleScull.part(), (scull) => {
    for (const [side, sign, , slope] of SCULLS) {
      const rest: number = Math.asin(slope);
      const tip = `stroke${side}Tip`;
      for (const degrees of [-60, 60]) {
        const turn: number = (degrees * Math.PI) / 180;
        const reach: number = 2.02 * Math.cos(rest);
        scull.shifts(tip, { [`stroke${side}Sweep`]: degrees }, [
          sign * reach * (Math.cos(turn) - 1),
          0,
          reach * Math.sin(turn),
        ]);
      }
      for (const degrees of [-20, 15]) {
        const lifted: number = rest - (degrees * Math.PI) / 180;
        scull.shifts(tip, { [`stroke${side}Dip`]: degrees }, [
          sign * 2.02 * (Math.cos(lifted) - Math.cos(rest)),
          2.02 * (Math.sin(rest) - Math.sin(lifted)),
          0,
        ]);
      }
      const flat = { [`stroke${side}Feather`]: 90 };
      scull.shifts(tip, flat, [0, 0, 0]);
      assertTriple(
        scull.port(tip, flat).along,
        [-sign * Math.sin(rest), -Math.cos(rest), 0],
        "a blade flat over the water",
      );
      scull.shifts(`bow${side}Tip`, { ...flat, [`stroke${side}Sweep`]: 60 }, [0, 0, 0]);
      scull.refuses(
        { [`stroke${side}Sweep`]: 61 },
        { [`stroke${side}Dip`]: 16 },
        { [`stroke${side}Dip`]: -21 },
        { [`stroke${side}Feather`]: -1 },
      );
    }
  }));

test("weighs a double scull as its shell and four sculls", (): void => {
  const weighs = (params: AutoMovieArchetypeDoubleScull.IPartParams, expected: number): void =>
    readPart(AutoMovieArchetypeDoubleScull.part(params), (scull) => {
      const { mass } = scull.weigh();
      assert.ok(Math.abs(mass - expected) <= 1e-6, `${mass} instead of ${expected}`);
    });
  weighs({}, 27 + 4 * 1.41);
  weighs({ hullMass: 30, oarMass: 2 }, 38);
  // The whole that an author states leaves the shell the rest.
  weighs({ mass: 40 }, 40);
  refusePart(AutoMovieArchetypeDoubleScull.part({ mass: 5 }), /positive/);
});
