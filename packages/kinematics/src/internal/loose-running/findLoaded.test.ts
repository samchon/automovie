import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import type { ITimed } from "../leg-solving/ITimed";
import { EMPTY_OUTSIDE } from "../outside-influence/EMPTY_OUTSIDE";
import type { IOutside } from "../outside-influence/IOutside";
import { forcesDuring } from "../outside-influence/forcesDuring";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { findLoaded } from "./findLoaded";

const MASS: number = 2;
const HALF: number = 0.1;
const G: number = -TRIAL_SETTING.gravity.y;
const BLOCK: IAutoMovieRig = createBlockRig({ id: "block", half: { x: HALF, y: HALF, z: HALF }, mass: MASS, sites: [] });
const timed: ITimed = {
  ...timeStaging({
    ...TRIAL_SETTING, id: "pulled", end: atMoment("end"), bodies: [placeBody("one", BLOCK), placeBody("other", BLOCK)], statements: [momentAt("begin", 0), momentAt("end", 4)],
  }),
  steps: [0, 1].map((body) => ({ stretches: [{ body, from: 0, to: 1 }], runs: [], after: new Int32Array(0) })),
};

/** A run that pulls the second body along X from the first to the second second. */
const pulls = (newtons: number): IOutside => ({
  ...EMPTY_OUTSIDE,
  loads: [{ of: "run", forces: [{ statement: -1, body: 1, force: standCurve("place", [newtons, 0, 0], { start: 1, end: 2 }), moment: null }] }],
});

describe("Loads that a step has not counted", (): void => {
  const known: readonly IOutside[] = [EMPTY_OUTSIDE, EMPTY_OUTSIDE];

  test("a body that is pulled answers, with the time of the pull", (): void => {
    const found = findLoaded(timed, known, pulls(MASS * G))!;
    // The first step settled the other body, so it stands.
    assert.deepEqual([found.step, found.bodies, found.interval], [1, [1], { start: 1, end: 2 }]);
    // A pull as great as the weight tips the body by its whole reach.
    assert.ok(found.off >= HALF, `${found.off} m`);
  });

  test("the same loads, and a pull below the tolerance, ask for nothing", (): void => {
    const known = [EMPTY_OUTSIDE, pulls(5)];
    assert.equal(findLoaded(timed, known, pulls(5)), null);
    assert.equal(findLoaded(timed, known, pulls(5.001)), null);
    assert.equal(findLoaded(timed, [undefined, undefined], pulls(5)), null);
  });
});

describe("Forces from outside over one time", (): void => {
  test("they are written over exactly that time, with nothing outside of their own seconds", (): void => {
    const [one, ...rest] = forcesDuring(pulls(5), [1], { start: 0, end: 4 });
    assert.equal(rest.length, 0);
    assert.deepEqual([one!.force.times[0], one!.force.times.at(-1)], [0, 4]);
    // The pull of 5 N lasts for one of the four seconds.
    const { times, coefficients, width } = one!.force;
    let sum: number = 0;
    for (let piece: number = 0; piece + 1 < times.length; ++piece) sum += coefficients[4 * width * piece]! * (times[piece + 1]! - times[piece]!);
    near(sum, 5, 1e-9, "newton seconds");
  });

  test("other bodies and other seconds have none", (): void => {
    assert.deepEqual(forcesDuring(pulls(5), [0], { start: 0, end: 4 }), []);
    assert.deepEqual(forcesDuring(pulls(5), [1], { start: 2, end: 4 }), []);
  });
});
