import type { IAutoMovieRig, IAutoMovieRigLink, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { viewPieces } from "../motion-measuring/viewPieces";
import { acceptStaged } from "../test/acceptStaged";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { onBody } from "../test/trial/onBody";
import { turnCountFaults } from "./turnCountFaults";

const UP: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const SECONDS: number = 6;

/** A rotor that spins about its z axis in a cradle, which tilts about x. */
function createRotor(): IAutoMovieRig {
  const base: IAutoMovieRig = createBlockRig({ id: "foot", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const linkOf = (id: string): IAutoMovieRigLink => ({ id, mass: null, solids: [] });
  const jointOf = (id: string, parent: string, child: string, direction: IAutoMovieVector3) => ({
    id, parent, child, frame: TRIAL_ORIGIN,
    motion: { type: "axes" as const, axes: [{ id: "turn", motion: "turn" as const, direction, rest: 0, range: { least: -3600, most: 3600 } }] },
  });
  return {
    ...base, links: [...base.links, linkOf("cradle"), linkOf("rotor")],
    joints: [jointOf("tilt", "footBody", "cradle", { x: 1, y: 0, z: 0 }), jointOf("spin", "cradle", "rotor", UP)],
  };
}

/** What is wrong with a count of turns about the world's z axis, and how often the rotor was looked at. */
function count(turns: number, spin: readonly number[], tilt: number | readonly number[] = 0) {
  const { motion, numberOf, schedule, staging } = playStated({
    end: SECONDS, bodies: [{ id: "gyro", rig: createRotor(), values: { tilt, spin } }],
    statements: [{
      type: "goal", id: "turns", when: { type: "moment", at: atMoment("last") },
      aim: { type: "frame", in: { type: "world" }, frame: onBody("gyro", "rotor"), turns: { axis: UP, count: turns } },
    }],
  });
  const props = {
    staging, schedule, pieces: viewPieces(staging, motion), reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })),
  } as unknown as AutoMovieKinematicsBaseChecking.IProps;
  const measure = vi.spyOn(AutoMovieKinematicsStatementMeasuring, "measure");
  try {
    const { faults, missing } = turnCountFaults(props, numberOf("turns"), { axis: UP, count: turns }, 0, SECONDS);
    assert.equal(missing, null);
    return { looks: measure.mock.calls.length, value: faults[0]?.remains.value ?? null };
  } finally {
    measure.mockRestore();
  }
}

const near = (value: number | null, expected: number, error: number): void =>
  assert.ok(value !== null && Math.abs(value - expected) <= error, `${value} is not ${expected}`);

describe("Turns that are counted since nothing holds a body", (): void => {
  test("the count nearest to the way that was turned holds, and any other one lacks what is beyond half a turn", (): void => {
    // Two turns and a quarter are 810 degrees.
    const spin: readonly number[] = [0, 810 / SECONDS];
    assert.equal(count(2, spin).value, null);
    near(count(1, spin).value, 810 - 540, 0.1);
    near(count(-2, spin).value, 810 + 540, 0.1);
    near(count(3, spin).value, 810 - 900, 0.1);
  });

  test("a turn whose speed is one cubic needs five looks, steady or not", (): void => {
    const steady = count(2, [0, 810 / SECONDS]);
    const eased = count(2, [0, 0, (3 * 810) / SECONDS ** 2, (-2 * 810) / SECONDS ** 3]);
    assert.deepEqual([steady, eased], [{ looks: 5, value: null }, { looks: 5, value: null }]);
  });

  test("an axis that tips over is followed more closely, and its turn is the sum along the stated axis", (): void => {
    // The rotor makes 810 degrees while its axis goes over by three quarter turns, so the mean of the cosine counts.
    const turned: number = -810 / (1.5 * Math.PI);
    const leaning = count(0, [0, 810 / SECONDS], [0, 270 / SECONDS]);
    assert.ok(leaning.looks > 5 && leaning.looks < 60 * SECONDS, `${leaning.looks}`);
    assert.equal(leaning.value, null);
    near(count(1, [0, 810 / SECONDS], [0, 270 / SECONDS]).value, turned - 180, 0.1);
  });
});
