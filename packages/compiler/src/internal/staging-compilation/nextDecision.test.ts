import type { IAutoMovieStagingPredicate, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { playFirstLeg } from "../test/playFirstLeg";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { TRIAL_LOCATION } from "../test/trial/TRIAL_LOCATION";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import type { IDecision } from "./IDecision";
import { decideAt } from "./decideAt";
import { momentKeys } from "./momentKeys";
import { nextDecision } from "./nextDecision";

/** The cart has come as many metres along its way. */
const beyond = (metres: number): IAutoMovieStagingPredicate => ({
  type: "within",
  measure: { type: "distance", from: TRIAL_WORLD, to: onBody("cart"), along: { x: 0, y: 0, z: 1 } },
  within: { least: metres },
});

/** The moment at which the cart has come as far, looked for from another moment on. */
const comes = (id: string, metres: number, after?: string): IAutoMovieStagingStatement => ({
  type: "instant", id, location: TRIAL_LOCATION,
  at: { type: "event", that: beyond(metres), ...(after === undefined ? {} : { after: atMoment(after) }) },
});

/** A choice between something that needs the cart to have come far, and nothing. */
const chooses = (at: string, metres: number): IAutoMovieStagingStatement => ({
  type: "choice", id: "chooses", location: TRIAL_LOCATION, at: atMoment(at),
  groups: [{ id: "far", when: beyond(metres), statements: [] }, { id: "near", statements: [] }],
});

/** Ask for the next decision from a second on, with every body finished up to another one. */
const ask = (statements: readonly IAutoMovieStagingStatement[], from: number = 0, finished: number = 4, passed: readonly string[] = []) => {
  const leg = playFirstLeg(createDrive(statements));
  const { staging, timed, motion } = leg;
  const keys = momentKeys(staging);
  const numberOf = (id: string): number => staging.statements.find(({ address }) => address.path.at(-1) === id)!.from;
  const answer = nextDecision({
    staging, timed, motion: () => motion, cut: null, finished: Float64Array.from(staging.bodies, () => finished),
    leg: { second: from, locks: [], passed: new Map(passed.map((id) => [keys[numberOf(id)]!, from])) },
  });
  return { ...leg, answer, numberOf };
};

describe("The end of a leg", (): void => {
  test("an event comes when the finished movement meets it", (): void => {
    const { answer, numberOf } = ask([comes("half way", 2)]);
    assert.ok(answer.success && answer.value !== null);
    // The cart moves evenly to both sides of its middle.
    near(answer.value.second, 2, 0.005, "the middle of the way");
    assert.deepEqual(answer.value.moments, [{ type: "event", moment: numberOf("half way") }]);
  });

  test("nothing is said of what is not finished", (): void => {
    assert.equal(ask([comes("half way", 2)], 0, 1).answer.value, null);
  });

  test("an event waits for the moment behind which it counts", (): void => {
    const { answer } = ask([comes("late", 1, "half")]);
    // It is true at that moment already, so it comes at once.
    assert.equal(answer.value?.second, 2);
  });

  test("one that waits for another event does not come before it", (): void => {
    const both = [comes("first", 1), comes("second", 0.5, "first")];
    const { answer, numberOf } = ask(both);
    assert.deepEqual(answer.value?.moments, [{ type: "event", moment: numberOf("first") }]);
  });

  test("one that has come is not looked for again, and one that never comes ends nothing", (): void => {
    assert.equal(ask([comes("half way", 2)], 2.5, 4, ["half way"]).answer.value, null);
    assert.equal(ask([comes("too far", 9)]).answer.value, null);
  });

  test("a choice ends the leg at the moment that it names, behind an earlier event", (): void => {
    const statements = [momentAt("late", 3), chooses("late", 3.95), comes("half way", 2)];
    assert.equal(ask(statements).answer.value?.moments[0]?.type, "event");
    const { answer, staging } = ask(statements, 2.5, 4, ["half way"]);
    const value: IDecision = { second: 3, moments: [{ type: "choice", moment: staging.choices[0]!.moment }], locks: [] };
    assert.deepEqual(answer.value, value);
  });
});

describe("What the end of a leg decides", (): void => {
  test("a choice takes the groups whose condition is met just then", (): void => {
    for (const [metres, groups] of [[2, [0, 1]], [3.95, [1]]] as const) {
      const { staging, timed, motion } = ask([momentAt("late", 3), chooses("late", metres)]);
      const decided = decideAt({ staging, timed, motion, decision: { second: 3, moments: [{ type: "choice", moment: staging.choices[0]!.moment }], locks: [] } });
      assert.ok(decided.success);
      assert.deepEqual(decided.value.map((one) => one.type === "taken" && [one.address.path, one.groups]), [[["chooses"], groups]]);
    }
  });

  test("a choice without a group that can be taken takes none and is told", (): void => {
    const { staging, timed, motion } = ask([
      momentAt("late", 3),
      { type: "choice", id: "chooses", location: TRIAL_LOCATION, at: atMoment("late"), groups: [{ id: "far", when: beyond(9), statements: [] }] },
    ]);
    const decided = decideAt({ staging, timed, motion, decision: { second: 3, moments: [{ type: "choice", moment: staging.choices[0]!.moment }], locks: [] } });
    assert.ok(!decided.success);
    assert.deepEqual(decided.errors.map(({ kind, segments }) => [kind, segments]), [["missed", ["statements", 5]]]);
    assert.deepEqual(decided.value.map((one) => one.type === "taken" && one.groups), [[]]);
  });

  test("a cycle that finishes its pass runs as many as have begun, and one that is cut ends no leg", (): void => {
    const turns = (pass: "finished" | "cut"): IAutoMovieStagingStatement => ({
      type: "cycle", id: "turns", location: TRIAL_LOCATION, from: atMoment("begin"), period: { least: 0.7, most: 0.7 },
      until: { type: "moment", at: atMoment("half"), pass }, members: [{ phase: 0, statements: [] }],
    });
    const { answer, staging, timed, motion } = ask([turns("finished")]);
    assert.ok(answer.success && answer.value !== null);
    assert.deepEqual([answer.value.second, answer.value.moments.map(({ type }) => type)], [2, ["run"]]);
    // The passes begin at 0, 0.7 and 1.4 s, and one at 2.1 s would begin behind the end.
    assert.deepEqual(decideAt({ staging, timed, motion, decision: answer.value }).value.map((one) => one.type === "run" && one.passes), [3]);
    assert.equal(ask([turns("cut")]).answer.value, null);
  });
});
