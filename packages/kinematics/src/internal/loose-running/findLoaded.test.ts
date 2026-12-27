import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { standCurve } from "../curve-writing/standCurve";
import { limitOf } from "../least-work/limitOf";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { EMPTY_OUTSIDE } from "../outside-influence/EMPTY_OUTSIDE";
import type { IOutside } from "../outside-influence/IOutside";
import { forcesDuring } from "../outside-influence/forcesDuring";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { keepRoot } from "../test/trial/keepRoot";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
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

/** What stands of a movement whose bodies nobody misses. */
const STANDS: AutoMovieKinematicsBaseChecking.IChecked = {
  violations: [], untested: [], spans: [], answers: { requirements: [], supports: [], clearances: [] },
};

describe("Loads that a step has not counted", (): void => {
  const known: readonly IOutside[] = [EMPTY_OUTSIDE, EMPTY_OUTSIDE];
  const pulled = (newtons: number): Parameters<typeof findLoaded>[2] => ({ outside: pulls(newtons), masses: [] });

  test("a couple that changes sign is not cancelled by its zero midpoint", () => {
    const span = { start: 1, end: 2 };
    const origin = standCurve("place", [0, 0, 0], span);
    const load = (x: number, slope: number, bend: number): IOutside => {
      const at = standCurve("place", [x, 0, 0], span);
      at.coefficients[1] = slope;
      at.coefficients[2] = bend;
      return { ...EMPTY_OUTSIDE, loads: [{ of: "run", forces: [20, -20].map((y, i) => ({
        statement: -1, body: 1, at: i ? at : origin, force: standCurve("place", [0, y, 0], span), moment: null,
      })) }] };
    };
    for (const outside of [load(-0.01, 0.02, 0), load(0, 0.04, -0.04)]) {
      const found = findLoaded(timed, known, { outside, masses: [] }, STANDS);
      assert.ok(found);
      assert.deepEqual([found.step, found.interval], [1, span]);
      near(found.off, 0.2 / (2 * 9.80665), 1e-12, "maximum displacement");
    }
    assert.equal(findLoaded(timed, known, { outside: load(0, 0, 0), masses: [] }, STANDS), null);
  });

  test("a body that is pulled answers, with the time of the pull", (): void => {
    const found = findLoaded(timed, known, pulled(MASS * G), STANDS)!;
    // The first step settled the other body, so it stands.
    assert.deepEqual([found.step, found.bodies, found.interval], [1, [1], { start: 1, end: 2 }]);
    // A pull as great as the weight tips the body by its whole reach.
    assert.ok(found.off >= HALF, `${found.off} m`);
  });

  test("the same loads, and a pull below the tolerance, ask for nothing", (): void => {
    const known = [EMPTY_OUTSIDE, pulls(5)];
    assert.equal(findLoaded(timed, known, { outside: known[1]!, masses: [] }, STANDS), null);
    assert.equal(findLoaded(timed, known, pulled(5), STANDS), null);
    assert.equal(findLoaded(timed, known, pulled(5.001), STANDS), null);
    assert.equal(findLoaded(timed, [undefined, undefined], pulled(5), STANDS), null);
  });

  /** Two bodies on ways of their own, or the first one free, and a relation between them or none. */
  const lay = (isFree: boolean, isHeld: boolean): ITimed => ({
    ...timeStaging({
      ...TRIAL_SETTING, id: "laid", end: atMoment("end"), bodies: [placeBody("one", BLOCK), placeBody("other", BLOCK)],
      statements: [
        momentAt("begin", 0), momentAt("end", 4),
        ...(isFree ? [] : [{ ...keepRoot("one"), id: "oneStays" }]),
        isHeld
          ? { type: "relation", id: "holds", meet: "frames", during: spanOf(atMoment("begin"), atMoment("end")), a: onBody("one"), b: onBody("other"), hold: {} }
          : { ...keepRoot("other"), id: "otherStays" },
      ],
    }),
    steps: timed.steps,
  });

  test("a body on a way of its own answers only where its mass was moved or where it tips over", (): void => {
    const own: ITimed = lay(false, false);
    const pull = pulled(MASS * G);
    assert.equal(findLoaded(own, known, pull, STANDS), null);
    const tips = (body: number): AutoMovieKinematicsBaseChecking.IChecked => ({
      ...STANDS,
      violations: [{
        of: limitOf("other", "base", "support", 0, "m"), statement: -1, bodies: Int32Array.of(body),
        interval: { start: 1, end: 2 }, worst: 1.5, remains: { value: -0.1, unit: "m" },
      }],
    });
    assert.equal(findLoaded(own, known, pull, tips(1))!.step, 1);
    // Nothing pushes the body that tips over then.
    assert.equal(findLoaded(own, known, pull, tips(0)), null);
    const massOver = (start: number, end: number): IMovement.IMass => ({
      phase: 0, interval: { start, end }, bodies: Int32Array.of(1), mass: MASS, centre: standCurve("place", [0, 0, 0], { start, end }), load: null, leads: false,
    });
    assert.equal(findLoaded(own, known, { ...pull, masses: [massOver(0, 4)] }, STANDS)!.step, 1);
    assert.equal(findLoaded(own, known, { ...pull, masses: [massOver(5, 6)] }, STANDS), null);
  });

  test("what pulls a held body reaches the step whose mass holds it", (): void => {
    const found = findLoaded(lay(true, true), known, pulled(MASS * G), STANDS)!;
    assert.deepEqual([found.step, found.bodies], [0, [1]]);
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
