import type { IAutoMovieStagingGoal, IAutoMovieStagingRelation, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { limitOf } from "../least-work/limitOf";
import type { ITimed } from "../leg-solving/ITimed";
import { partedLoad } from "../test/partedLoad";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { countRootReads } from "../test/trial/countRootReads";
import { createCartRig } from "../test/trial/createCartRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import type { IMassAsked } from "./IMassAsked";
import { findTipped } from "./findTipped";

test("a root whose way goals settle is led by its mass from the round in which it tips over", (): void => {
  for (const id of ["cart", "someone"]) {
    const wheel: IAutoMovieStagingRelation = {
      type: "relation", id: "wheel", meet: "frames", during: spanOf(atMoment("begin")),
      a: onBody("ground", "floor"), b: onBody(id, "frontWheel"),
    };
    const goal: IAutoMovieStagingGoal = goalOnPlace("ends", atMoment("end"), onBody(id), { x: 0, y: 0.5, z: 0 });
    const askedOf = (statements: readonly IAutoMovieStagingStatement[], worsts: readonly number[], prior: readonly IMassAsked[] = [], renewals?: boolean[]): readonly IMassAsked[] => {
      const timed: ITimed = timeStaging({
        ...TRIAL_SETTING, id: "stated", end: atMoment("end"),
        bodies: [placeBody(id, { ...createCartRig(id, [{ id: "front", steers: false }]), id }), placeGround()],
        statements: [momentAt("begin", 0), momentAt("end", 2), ...statements],
      });
      const step: number = timed.steps.findIndex(({ stretches }) => stretches.some(({ body }) => body === 0));
      return worsts.reduce<readonly IMassAsked[]>((before, worst) => {
        const result = findTipped(timed, step, {
          violations: [{
            of: limitOf(id, "base", "support", 0, "m"), statement: -1, bodies: Int32Array.of(0),
            interval: { start: worst - 0.1, end: worst + 0.1 }, worst, remains: { value: -0.1, unit: "m" },
          }],
          untested: [], spans: [], answers: { requirements: [], supports: [], clearances: [] },
        }, before);
        renewals?.push(result.isLedAnew);
        return result.asked;
      }, prior);
    };
    const led: IMassAsked = { body: 0, interval: { start: 0, end: 2 }, until: 2, isLed: true };
    assert.deepEqual(askedOf([wheel, goal], [0.5]), [led]);
    assert.deepEqual(askedOf([goal, wheel], [0.5, 1.5]), [led], "a second miss asks for nothing more");
    for (const [prior, changes] of [
      [[{ ...led, interval: { ...led.interval } }], false],
      [[{ body: 0, interval: led.interval, isLed: true }], false],
      [[{ ...led, until: 1 }], true],
      [[{ ...led, interval: { start: 0, end: 3 } }], false],
      [[{ ...led, interval: { start: 0, end: 1 }, until: 1 }], true],
      [[{ ...led, body: 1 }], true],
      [[{ ...led, isLed: false }], true],
      [[{ ...led, interval: { start: 1, end: 2 } }, { ...led, interval: { start: 0, end: 1 }, until: 1 }], false],
      [[{ ...led, interval: { start: 1 + Number.EPSILON, end: 2 } }, { ...led, interval: { start: 0, end: 1 }, until: 1 }], true],
    ] as const) {
      const renewals: boolean[] = [];
      const requests = askedOf([wheel, goal], [0.5, 1, 1.5], prior, renewals);
      assert.deepEqual(renewals, [changes, false, false]);
      if (changes) assert.deepEqual(requests.filter((one) => one.body === 0 && one.isLed), [led]);
    }
    assert.deepEqual(askedOf([wheel, goal], []), [], "nothing tips over");
    assert.deepEqual(askedOf([wheel], [0.5]), [], "its mass leads it in every round");
  }
});

test("support corrections read root sections only when a body tips", (): void => {
  const rig: ITimed["staging"]["bodies"] = partedLoad().staging.bodies;
  const request: IMassAsked = { body: 0, interval: { start: 0, end: 1 }, isLed: false };
  const miss: AutoMovieKinematicsBaseChecking.IViolation = {
    of: limitOf("load", "base", "support", 0, "m"), statement: -1, bodies: Int32Array.of(0),
    interval: request.interval, worst: 0.5, remains: { value: -0.1, unit: "m" },
  };
  const other: AutoMovieKinematicsBaseChecking.IViolation = { ...miss, of: limitOf("load", "base", "clearance", 0, "m") };
  for (const body of [rig[1]!, rig[0]!]) {
    const timed: ITimed = timeStaging({
      ...TRIAL_SETTING, id: "carry", end: atMoment("end"), bodies: [placeBody("load", body.rig.rig)],
      statements: [momentAt("start", 0), momentAt("end", 1)],
    });
    for (const violations of [[miss, other], [other], []]) {
      const checked: AutoMovieKinematicsBaseChecking.IChecked = {
        violations, untested: [], spans: [], answers: { requirements: [], supports: [], clearances: [] },
      };
      const { value, reads, once }: ReturnType<typeof countRootReads<ReturnType<typeof findTipped>>> =
        countRootReads(timed, (input: ITimed): ReturnType<typeof findTipped> => findTipped(input, 0, checked, [request]));
      assert.deepEqual(value.violations, violations.includes(miss) ? [miss] : []);
      assert.deepEqual(value.asked, [request]);
      assert.ok(once > 0);
      assert.equal(reads, violations.includes(miss) ? once : 0);
    }
  }
});
