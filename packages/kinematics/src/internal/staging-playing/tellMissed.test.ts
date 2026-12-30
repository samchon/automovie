import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStaging,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingGoal,
  IAutoMovieStagingOutcome,
  IAutoMovieStagingReport,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsStagingOpening } from "../../services/AutoMovieKinematicsStagingOpening";
import { AutoMovieKinematicsStagingPlaying } from "../../services/AutoMovieKinematicsStagingPlaying";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { tellMissed } from "./tellMissed";

/** Numbers of the two goals and of the relation in the list of statements. */
const WISH = 2;
const DEMAND = 3;
const HOLD = 4;

/** Two boxes that hold together. The first one shall be somewhere, once as a wish and once as a demand. */
const resolved: IAutoMovieResolvedStaging = readStaging();

describe("What the played motion does not reach", (): void => {
  test("a wish that is missed is a warning and a demand an error, each at its place with its size", (): void => {
    assert.equal(AutoMovieKinematicsStagingPlaying.judge(met(), false), "passed");
    assert.equal(AutoMovieKinematicsStagingPlaying.judge({ ...met(), wish: true }, false), null);
    assert.equal(AutoMovieKinematicsStagingPlaying.judge({
      ...met(), outcome: { type: "untested", missing: "a report of this movement" },
    }, false), "unverified");
    const found = tell({ statements: { [WISH]: [nearest(0.02, 1, 2, 1.5)], [DEMAND]: [nearest(0.6, 3, 4, 4)] } });
    assert.deepEqual(found.map(({ severity, kind, segments, value }) => ({ severity, kind, segments, value })), [
      { severity: "warning", kind: "missed", segments: ["statements", WISH], value: 0.02 },
      { severity: "error", kind: "missed", segments: ["statements", DEMAND, "required"], value: 0.6 },
    ]);
    assert.match(found[0]!.reason, /^The goal wish is missed by 0\.02 m\..* from 1 s to 2 s, most at 1\.5 s\./);
  });

  test("a relation that is missed is an error with its name and size, one that nobody decided a warning of another kind, and the same miss of a wish a warning", (): void => {
    const undecided: IAutoMovieStagingAnswer = { ...met(), outcome: { type: "undecided", reason: "The rounds ended." }, worst: null };
    const against = { type: "statement", statement: resolved.statements[DEMAND]!.address } as const;
    for (const [answer, severity, kind, reason] of [
      [nearest(0.02, 1, 2, 1.5), "error", "missed", /^The relation holds is missed by 0\.02 m\./],
      // Yielding to what is stronger is a miss like any other one.
      [nearest(0.02, 1, 2, 1.5, "m", [against]), "error", "missed", /^The relation holds is missed by 0\.02 m\..* Against it stands the statement demand\./],
      [{ ...met(), outcome: { type: "impossible", remains: { value: 0.3, unit: "m" }, reason: "It is too far.", against: [] } }, "error", "missed", /^The relation holds cannot be met by any motion: .*0\.3 m are missing\./],
      [undecided, "warning", "undecided", /^The relation holds was not decided: The rounds ended\./],
    ] as const) {
      assert.equal(AutoMovieKinematicsStagingPlaying.judge(answer, true), null);
      assert.equal(AutoMovieKinematicsStagingPlaying.judge(answer, false), severity === "error" ? "failed" : "unverified");
      const [wish, relation, ...rest] = tell({ statements: { [WISH]: [answer], [HOLD]: [answer] } });
      assert.deepEqual(rest, []);
      assert.deepEqual([relation!.severity, relation!.kind, relation!.segments], [severity, kind, ["statements", HOLD]]);
      assert.match(relation!.reason, reason);
      assert.deepEqual([wish!.severity, wish!.kind, wish!.segments], ["warning", kind, ["statements", WISH]]);
    }
  });

  test("what a statement only prefers is a warning, also beside a smaller miss of what it states", (): void => {
    const preferred: IAutoMovieStagingAnswer = { ...nearest(0.8, 0, 4, 4, "s"), part: "prefers", wish: true };
    const found = tell({ statements: { [HOLD]: [preferred, nearest(0.1, 4, 4, 4, "s")] } });
    assert.deepEqual(found.map(({ severity, segments, value }) => [severity, segments, value]), [
      ["warning", ["statements", HOLD], 0.8],
      ["error", ["statements", HOLD], 0.1],
    ]);
  });

  test("many misses of one place are told once for each unit, where each is greatest", (): void => {
    const again: IAutoMovieResolvedStaging = { ...resolved, statements: [...resolved.statements, resolved.statements[WISH]!] };
    const found = tell({
      statements: {
        [WISH]: [nearest(0.02, 0, 1, 0.5), nearest(-0.05, 1, 2, 1.25), nearest(3, 1, 2, 1, "deg"), met()],
        [resolved.statements.length]: [nearest(0.03, 5, 6, 5.5), nearest(-4, 5, 6, 6, "deg")],
      },
    }, again);
    assert.deepEqual(found.map(({ segments, value }) => [segments[1], value]), [[WISH, -0.05], [WISH, -4]]);
    assert.match(found[0]!.reason, /most at 1\.25 s/);
  });

  test("what was met is not told, and what nobody tested is told for a demand alone", (): void => {
    const untested: IAutoMovieStagingAnswer = { ...met(), outcome: { type: "untested", missing: "a mass" }, worst: null };
    assert.deepEqual(tell({ statements: { [WISH]: [met()], [DEMAND]: [met()] } }), []);
    const found = tell({ statements: { [WISH]: [untested], [DEMAND]: [untested] } });
    assert.deepEqual(found.map(({ severity, kind, segments }) => [severity, kind, segments[1]]), [["error", "uncalculated", DEMAND]]);
  });

  test("a limit that is passed and a pair that goes into each other are told at the body, with what stands against them", (): void => {
    const limit = { type: "limit", body: "second", part: "hinge", field: "speed", limit: { value: 90, unit: "deg/s" } } as const;
    const wish = { type: "statement", statement: resolved.statements[WISH]!.address } as const;
    const found = tell({
      limits: [{ limit, answer: nearest(-12, 1, 2, 1, "deg/s", [wish]) }, { limit, answer: nearest(-30, 2, 3, 3, "deg/s") }],
      pairs: [{ a: "first", b: "second", meeting: null, least: { value: -0.01, unit: "m" }, answer: nearest(0.03, 0, 1, 1) }],
    });
    assert.deepEqual(found.map(({ severity, segments, value }) => [severity, segments, value]), [
      ["error", ["bodies", 1], -30],
      ["error", ["bodies", 0], 0.03],
    ]);
    assert.match(found[0]!.reason, /`speed` of hinge, 90 deg\/s/);
    assert.match(found[1]!.reason, /between first and second/);
    assert.match(tell({ limits: [{ limit, answer: nearest(-12, 1, 2, 1, "deg/s", [wish]) }] })[0]!.reason, /Against it stands the statement wish\./);
  });

  test("a body that nothing bears is told at it, and where no amount would do no number is named", (): void => {
    const limit = { type: "limit", body: "second", part: "box", field: "support", limit: { value: 0, unit: "m" } } as const;
    const [tips] = tell({ limits: [{ limit, answer: nearest(-0.2, 1, 2, 2) }] });
    assert.deepEqual([tips!.severity, tips!.kind, tips!.segments, tips!.value], ["error", "missed", ["bodies", 1], -0.2]);
    const [falls] = tell({ limits: [{ limit, answer: nearest(-0.2, 1, 2, 2) }, { limit, answer: nearest(-Infinity, 2, 3, 2) }] });
    assert.deepEqual([falls!.kind, falls!.value], ["missed", null]);
    assert.match(falls!.reason, /`support` of box, 0 m, is missed, and no amount would do\..* from 2 s to 3 s/);
  });

  test("equally unbounded support misses report the greatest friction shortfall in either order", () => {
    const limit = { type: "limit", body: "second", part: "box", field: "support", limit: { value: 0, unit: "m" } } as const;
    const load = (at: number, asked: number) => ({
      limit, answer: nearest(-Infinity, at, at + 0.02, at, "m", [{
        type: "limit", body: "second", part: "foot", field: "friction",
        limit: { value: 0.6, unit: "1" }, asked: { value: asked, unit: "1" },
      }]),
    });
    const early = load(1.3, 0.8916232527);
    const late = load(1.6424621125123535, 30.5532036387);
    for (const limits of [[early, late], [late, early]]) {
      const found = tell({ limits });
      assert.equal(found.length, 1);
      assert.equal(found[0]!.value, null);
      assert.match(found[0]!.reason, /most at 1\.6424621125123535 s.*at least 30\.5532036387/);
    }
  });

  test("a stalled repair reports the selected movement and keeps the signed residual", () => {
    for (const work of ["clearance", "momentum"] as const) {
      const round = {
        work, bodies: ["first"], interval: { start: 1, end: 2 },
        rounds: 1, termination: "stalled", remains: { value: -0.003, unit: "m" },
      } as const;
      const [entry] = tell({ rounds: [round] });
      assert.equal(entry!.termination, "stalled");
      assert.equal(entry!.kind, "undecided");
      assert.equal(entry!.witness?.measured, -0.003);
      assert.match(entry!.reason, /-0\.003 m remaining in the selected movement/);
      assert.doesNotMatch(entry!.reason, /last attempt/);
    }
  });

  test("a rejected refinement reports the last attempt separately from the selected movement", (): void => {
    const limit = { type: "limit", body: "second", part: "box", field: "support", limit: { value: 0, unit: "m" } } as const;
    const [selected, last] = tell({
      limits: [{ limit, answer: nearest(-0.002, 1, 2, 1.5) }],
      rounds: [{ work: "refinement", bodies: ["second"], interval: { start: 1, end: 2 }, rounds: 3, remains: { value: -0.04, unit: "m" } }],
    });
    assert.equal(selected!.value, -0.002);
    assert.equal(selected!.kind, "missed");
    assert.equal(last!.kind, "undecided");
    assert.equal(last!.value, 3);
    assert.match(last!.reason, /refinement rounds.*-0\.04 m remaining in the last attempt/);
    assert.doesNotMatch(selected!.reason, /0\.04/);
  });

  test("rounds that stopped before a meeting settled are told as undecided at its first body", (): void => {
    const round = {
      work: "meeting", bodies: ["second", "first"], interval: { start: 0.25, end: 0.5 },
      rounds: 4, remains: { value: 0.03, unit: "m" },
    } as const;
    const found = tell({ rounds: [round] });
    assert.deepEqual(AutoMovieKinematicsStagingPlaying.tellRounds(round, ["bodies", 1]), found[0]);
    assert.deepEqual(found.map(({ severity, kind, segments, value }) => [severity, kind, segments, value]), [["warning", "undecided", ["bodies", 1], 4]]);
    assert.match(found[0]!.reason, /second, first stopped after 4 rounds from 0\.25 s to 0\.5 s with 0\.03 m remaining in the last attempt\.$/);
    assert.equal(found[0]!.termination, "exhausted");
    assert.deepEqual(found[0]!.witness, {
      task: 'round:meeting:["second","first"]',
      measured: 0.03,
      unit: "m",
      interval: { start: 0.25, end: 0.5 },
    });
  });
});

function nearest(
  value: number,
  start: number,
  end: number,
  worst: number,
  unit: Extract<IAutoMovieStagingOutcome, { readonly type: "nearest" }>["remains"]["unit"] = "m",
  against: Extract<IAutoMovieStagingOutcome, { readonly type: "nearest" }>["against"] = [],
): IAutoMovieStagingAnswer {
  return { interval: { start, end }, part: null, outcome: { type: "nearest", remains: { value, unit }, against }, worst };
}

function met(): IAutoMovieStagingAnswer {
  return { interval: { start: 0, end: 4 }, part: null, outcome: { type: "met", remains: { value: 0, unit: "m" }, by: "proof" }, worst: 0 };
}

/** What a report with these answers and nothing else has told of it. */
function tell(
  given: Partial<Pick<IAutoMovieStagingReport, "limits" | "pairs" | "rounds">> & {
    readonly statements?: Readonly<Record<number, readonly IAutoMovieStagingAnswer[]>>;
  },
  staging: IAutoMovieResolvedStaging = resolved,
): ReturnType<typeof tellMissed> {
  return tellMissed({
    staging,
    report: {
      type: "staging-report", staging: staging.staging.id, motion: "", asked: [], corrections: null, comfort: null,
      rounds: given.rounds ?? [],
      limits: given.limits ?? [],
      pairs: given.pairs ?? [],
      statements: staging.statements.map(({ statement, address, location }, number) => ({
        statement: address, location, answers: given.statements?.[number] ?? [], unread: [], assumed: [], removed: null,
        ...(statement.type === "goal" && !statement.required && { wish: true }),
      })),
    },
  });
}

function readStaging(): IAutoMovieResolvedStaging {
  const goal = (id: string, required: boolean): IAutoMovieStagingGoal => ({
    type: "goal", id, when: { type: "moment", at: atMoment("end") }, required,
    aim: { type: "frame", in: TRIAL_WORLD, frame: onBody("first") },
  });
  const block = (id: string): ReturnType<typeof placeBody> =>
    placeBody(id, createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] }), {}, true);
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "missed", end: atMoment("end"),
    bodies: [block("first"), block("second")],
    statements: [
      momentAt("begin", 0), momentAt("end", 4), goal("wish", false), goal("demand", true),
      { type: "relation", id: "holds", during: spanOf(atMoment("begin")), meet: "frames", a: onBody("first"), b: onBody("second") },
    ],
  };
  const found = AutoMovieKinematicsStagingOpening.read({ passes: bindPasses(), staging, rig: () => { throw new Error("Every body states its rig in place."); } });
  assert.ok(found.success, found.success ? "" : JSON.stringify(found.errors.map(({ reason }) => reason)));
  return found.value.staging;
}
