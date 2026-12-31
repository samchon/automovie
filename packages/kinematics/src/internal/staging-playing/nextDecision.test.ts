import type {
  IAutoMovieStagingPredicate,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsStagingNaming } from "../../services/AutoMovieKinematicsStagingNaming";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { judgeCondition } from "../condition-judging/judgeCondition";
import { playFirstLeg } from "../test/playFirstLeg";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { decideAt } from "./decideAt";
import { nextDecision } from "./nextDecision";

/** The cart has come as many metres along its way. */
const beyond = (metres: number): IAutoMovieStagingPredicate => ({
  type: "within",
  measure: { type: "distance", from: TRIAL_WORLD, to: onBody("cart"), along: { x: 0, y: 0, z: 1 } },
  within: { least: metres },
});

/** The moment at which the cart has come as far, looked for from another moment on. */
const comes = (id: string, metres: number, after?: string): IAutoMovieStagingStatement => ({
  type: "instant", id,
  at: { type: "event", that: beyond(metres), ...(after === undefined ? {} : { after: atMoment(after) }) },
});

/** A choice between something that needs the cart to have come far, and nothing. */
const chooses = (at: string, metres: number, seed?: number): IAutoMovieStagingStatement => ({
  type: "choice", id: "chooses", at: atMoment(at),
  ...(seed === undefined ? {} : { seed }),
  groups: [{ id: "far", when: beyond(metres), statements: [] }, { id: "near", statements: [] }],
});

/** Ask for the next decision from a second on, with every body finished up to another one. */
const ask = (statements: readonly IAutoMovieStagingStatement[], from: number = 0, finished: number = 4, passed: readonly string[] = []) => {
  const leg = playFirstLeg(createDrive(statements));
  const { staging, timed, motion } = leg;
  const keys = AutoMovieKinematicsStagingNaming.nameMoments(staging);
  const numberOf = (id: string): number => staging.statements.find(({ address }) => address.path.at(-1) === id)!.from;
  const answer = nextDecision({
    staging, timed, motion: () => motion, cut: null, finished: Float64Array.from(staging.bodies, () => finished),
    leg: { second: from, locks: [], passed: new Map(passed.map((id) => [keys[numberOf(id)]!, from])) },
  });
  return { ...leg, answer, numberOf };
};

describe("The end of a leg", (): void => {
  test("an event without bodies respects the draft horizon and a longer window reopens it", () => {
    const { staging, timed, motion } = playFirstLeg(createDrive([{
      type: "instant", id: "byClock", at: { type: "event", that: { type: "after", moment: atMoment("half") } },
    }]));
    const missed: NonNullable<Parameters<typeof nextDecision>[0]["missed"]> = new Map();
    let drafts = 0;
    const read = (horizon: number) => nextDecision({
      staging, timed, cut: null, missed, horizon,
      motion: () => { ++drafts; return motion; },
      finished: Float64Array.from(staging.bodies, () => 4),
      leg: { second: 0, locks: [], passed: new Map() },
    });
    const before = read(1);
    assert.deepEqual(before, { success: true, value: null });
    assert.deepEqual([...missed.values()], [{ start: 0, end: 1 + staging.staging.tolerance.time }]);
    assert.deepEqual(read(1), before);
    assert.equal(drafts, 0);
    const after = read(3);
    assert.ok(after.success);
    assert.equal(after.value?.second, 2);
    assert.equal(drafts, 0);
    assert.deepEqual(read(1), before);
    assert.equal(drafts, 0);
  });

  test("nested schedule predicates need no draft and measured events share one", () => {
    const clock: IAutoMovieStagingPredicate = {
      type: "all", of: [
        { type: "active", statement: "drives" },
        { type: "not", of: { type: "not", of: { type: "after", moment: atMoment("half") } } },
      ],
    };
    const event: IAutoMovieStagingStatement = {
      type: "instant", id: "clock", at: { type: "event", that: clock },
    };
    for (const physical of [false, true]) {
      const { staging, timed, motion } = playFirstLeg(createDrive([
        event,
        ...(physical ? [{
          type: "instant" as const, id: "first",
          at: {
            type: "event" as const,
            that: { type: "all" as const, of: [{ type: "active" as const, statement: "drives" }, beyond(1)] },
          },
        }, comes("last", 3)] : []),
      ]));
      let writes = 0;
      const result = nextDecision({
        staging, timed, cut: null,
        motion: () => { ++writes; return motion; },
        leg: { second: 0, locks: [], passed: new Map() },
        finished: Float64Array.from(staging.bodies, () => 4),
      });
      assert.ok(result.success && result.value);
      assert.equal(result.value.moments.length, 1);
      assert.equal(result.value.moments[0]!.moment, staging.statements[physical ? 5 : 4]!.from);
      assert.equal(writes, physical ? 1 : 0);
      const full = judgeCondition({
        staging: timed.staging, schedule: timed.schedule, tracks: timed.tracks, motion,
        statement: staging.statements[physical ? 5 : 4]!, interval: { start: 0, end: 4 },
        first: true, side: "right",
      });
      assert.ok(full.success);
      assert.equal(result.value.second, full.value.first);
      if (!physical) assert.equal(result.value.second, 2);
    }
  });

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
    const value: AutoMovieKinematicsStepPlaying.IDecision = { second: 3, moments: [{ type: "choice", moment: staging.choices[0]!.moment }], locks: [] };
    assert.deepEqual(answer.value, value);
  });
});

describe("What the end of a leg decides", (): void => {
  test("a choice takes the first met group unseeded and all met groups when seeded", (): void => {
    for (const [metres, seed, groups] of [[2, undefined, [0]], [3.95, undefined, [1]], [2, 1, [0, 1]], [3.95, 1, [1]]] as const) {
      const { staging, timed, motion } = ask([momentAt("late", 3), chooses("late", metres, seed)]);
      const charges: string[] = [];
      const decided = decideAt({
        staging, timed, motion,
        debit: (resource) => { charges.push(resource); },
        decision: { second: 3, moments: [{ type: "choice", moment: staging.choices[0]!.moment }], locks: [] },
      });
      assert.deepEqual(charges, ["operations"]);
      assert.ok(decided.success);
      assert.deepEqual(decided.value.map((one) => one.type === "taken" && [one.address.path, one.groups]), [[["chooses"], groups]]);
    }
  });

  test("an unseeded choice takes its first met group past a later undecided condition, while earlier undecided and seeded choices stay undecided", (): void => {
    const met: IAutoMovieStagingPredicate = { type: "after", moment: atMoment("half") };
    const unknown: IAutoMovieStagingPredicate = {
      type: "within",
      measure: { type: "distance", from: TRIAL_WORLD, to: onBody("cart"), along: { x: 0, y: 0, z: 1 } },
      within: { least: 2 },
    };
    const absentMotion = (motion: ReturnType<typeof ask>["motion"]) => ({
      ...motion,
      bodies: motion.bodies.map((body) => ({ ...body, exists: [{ start: 0, end: 1 }] })),
    });
    const run = (groups: readonly { readonly when?: IAutoMovieStagingPredicate }[], seed?: number, hideCart: boolean = false) => {
      const choice: IAutoMovieStagingStatement = {
        type: "choice",
        id: "chooses",
        at: atMoment("late"),
        ...(seed === undefined ? {} : { seed }),
        groups: groups.map(({ when }, index) => ({
          id: `g${index}`,
          ...(when === undefined ? {} : { when }),
          statements: [],
        })),
      };
      const { staging, timed, motion } = ask([momentAt("late", 3), choice]);
      return decideAt({
        staging,
        timed,
        motion: hideCart ? absentMotion(motion) : motion,
        decision: { second: 3, moments: [{ type: "choice", moment: staging.choices[0]!.moment }], locks: [] },
      });
    };
    // Unseeded: [first = met, second = undecided (absent cart), fallback] -> takes [0], zero errors.
    const shortCircuited = run([{ when: met }, { when: unknown }, {}], undefined, true);
    assert.ok(shortCircuited.success);
    assert.deepEqual(shortCircuited.value.map((one) => one.type === "taken" && one.groups), [[0]]);

    // Unseeded: [first = undecided (absent cart), second = met] -> stays undecided with error on group 0.
    const blockedEarlier = run([{ when: unknown }, { when: met }], undefined, true);
    assert.ok(!blockedEarlier.success);
    assert.deepEqual(blockedEarlier.errors.map(({ kind, segments }) => [kind, segments]), [["undecided", ["statements", 5, "groups", 0, "when"]]]);
    assert.deepEqual(blockedEarlier.value.map((one) => one.type === "taken" && one.groups), [[]]);

    // Seeded: [first = met, second = undecided (absent cart)] -> stays undecided with error on group 1.
    const seededUndecided = run([{ when: met }, { when: unknown }], 7, true);
    assert.ok(!seededUndecided.success);
    assert.deepEqual(seededUndecided.errors.map(({ kind, segments }) => [kind, segments]), [["undecided", ["statements", 5, "groups", 1, "when"]]]);
    assert.deepEqual(seededUndecided.value.map((one) => one.type === "taken" && one.groups), [[]]);
  });

  test("a choice without a group that can be taken takes none and is told", (): void => {
    const { staging, timed, motion } = ask([
      momentAt("late", 3),
      { type: "choice", id: "chooses", at: atMoment("late"), groups: [{ id: "far", when: beyond(9), statements: [] }] },
    ]);
    const decided = decideAt({ staging, timed, motion, decision: { second: 3, moments: [{ type: "choice", moment: staging.choices[0]!.moment }], locks: [] } });
    assert.ok(!decided.success);
    assert.deepEqual(decided.errors.map(({ kind, segments }) => [kind, segments]), [["missed", ["statements", 5]]]);
    assert.deepEqual(decided.value.map((one) => one.type === "taken" && one.groups), [[]]);
  });

  test("a cycle that finishes its pass runs as many as have begun, and one that is cut ends no leg", (): void => {
    const turns = (pass: "finished" | "cut"): IAutoMovieStagingStatement => ({
      type: "cycle", id: "turns", from: atMoment("begin"), period: { least: 0.7, most: 0.7 },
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

test("a decision with no conditions never copies the clock or the statements", () => {
  const { staging, timed, motion } = playFirstLeg(createDrive([]));
  for (const size of [8, 16]) {
    let visits = 0;
    let reads = 0;
    const moments = Array.from({ length: size }, (_, moment) => ({
      type: "event" as const, get moment() { ++visits; return moment; },
    }));
    const before = timed.schedule.seconds.slice();
    const result = decideAt({
      staging, motion,
      debit: () => assert.fail("No choice is made by these events."),
      timed: {
        ...timed,
        schedule: { ...timed.schedule, get seconds() { ++reads; return timed.schedule.seconds; } },
        staging: { ...timed.staging, get statements() { ++reads; return timed.staging.statements; } },
      },
      decision: { second: 2, moments, locks: [] },
    });
    assert.deepEqual(result, { success: true, value: [] });
    assert.equal(visits, size);
    assert.equal(reads, 0);
    assert.deepEqual(timed.schedule.seconds, before);
  }
});
