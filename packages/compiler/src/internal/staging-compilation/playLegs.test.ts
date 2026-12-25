import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieInstantReference,
  IAutoMovieResolvedDecision,
  IAutoMovieResolvedPieces,
  IAutoMovieStaging,
  IAutoMovieStagingPredicate,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import {
  AutoMovieKinematicsMovementJoining,
  AutoMovieKinematicsMovementWriting,
  AutoMovieKinematicsStagingOpening,
  type AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../records/createDatabase";
import { playInLegs } from "../test/playInLegs";
import { read } from "../test/read";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createDrive } from "../test/trial/createDrive";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { plannedHorizon } from "./plannedHorizon";
import { playLeg } from "./playLeg";
import { playLegs } from "./playLegs";
import { preparePlannedHorizon } from "./preparePlannedHorizon";
import { registerPasses } from "./registerPasses";

type Played = ReturnType<typeof playInLegs>;

/** The cart has come as many metres along its way. It drives 4 m in 4 s, evenly to both sides of the middle. */
const beyond = (metres: number): IAutoMovieStagingPredicate => ({
  type: "within", within: { least: metres },
  measure: { type: "distance", from: TRIAL_WORLD, to: onBody("cart"), along: { x: 0, y: 0, z: 1 } },
});
const comes = (id: string, metres: number, after?: string): IAutoMovieStagingStatement => ({
  type: "instant", id,
  at: { type: "event", that: beyond(metres), ...(after === undefined ? {} : { after: atMoment(after) }) },
});
const goes = (id: string, body: string, at: IAutoMovieInstantReference, x: number): IAutoMovieStagingStatement =>
  goalOnPlace(id, at, onBody(body), { x, y: 0, z: 0 });

/** The drive without its crate, with a second box 1 m to the other side. */
const stage = (statements: readonly IAutoMovieStagingStatement[]): IAutoMovieStaging => {
  const drive: IAutoMovieStaging = createDrive(statements);
  const rig = createBlockRig({ id: "other", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
  return {
    ...drive,
    bodies: [
      ...drive.bodies.filter(({ id }) => id !== "crate"),
      placeBody("other", rig, { place: { position: { x: -1, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }, true),
    ],
  };
};

const numberOf = ({ timed }: Played, body: string): number => timed.staging.bodies.findIndex(({ id }) => id === body);
const entriesOf = (played: Played, body: string): readonly IAutoMovieResolvedPieces[] =>
  played.played.movement.pieces.filter((one) => one.body === numberOf(played, body));

/** The curves of a body up to a second. */
const upTo = (played: Played, body: string, second: number): readonly IAutoMovieResolvedPieces[] =>
  entriesOf(played, body)
    .filter(({ interval }) => interval.start < second)
    .map((one) => AutoMovieKinematicsMovementJoining.cut(one, { start: one.interval.start, end: Math.min(one.interval.end, second) }));

/** Metres along X at which a body is. */
const readX = (played: Played, body: string, second: number): number => {
  const entry = entriesOf(played, body).find(({ interval }) => interval.start < second && second <= interval.end);
  assert.ok(entry !== undefined && entry.place !== null, `${body} has no place at ${second} s.`);
  const place: Float64Array = new Float64Array(3);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(entry.place, second, "left", place);
  return place[0]!;
};

describe("A staging that is played from one decision to the next", (): void => {
  const plain: Played = playInLegs(stage([]));
  const half: readonly IAutoMovieStagingStatement[] = [comes("half way", 2)];
  const far: Played = playInLegs(stage([...half, goes("reaches", "box", atMoment("half way", 1), 3)]));
  const event: number = far.legs[1]!.second;

  test("one that decides nothing has one leg, in which every body begins", (): void => {
    assert.deepEqual(plain.legs, [{ second: -Infinity, bodies: ["cart", "box", "other"] }]);
  });

  test("an event ends the leg, and only the body that it concerns begins anew", (): void => {
    near(event, 2, 0.005, "the middle of the way");
    assert.deepEqual(far.legs.slice(1), [{ second: event, bodies: ["box"] }]);
  });

  test("what follows on the event is reached", (): void => {
    near(readX(far, "box", event + 1), 3, 1e-4, "the place of the box");
    assert.deepEqual(far.findings, []);
  });

  test("the movement before an event has the same bits whatever follows it", (): void => {
    const close: Played = playInLegs(stage([...half, goes("reaches", "box", atMoment("half way", 0.5), 1.5)]));
    assert.equal(close.legs[1]!.second, event);
    for (const body of ["cart", "box", "other"]) assert.deepEqual(upTo(close, body, event), upTo(far, body, event));
  });

  test("a body that nothing concerns has the bits of the staging without the event", (): void => {
    for (const body of ["cart", "other"]) assert.deepEqual(entriesOf(far, body), entriesOf(plain, body));
  });

  test("events at one second end one leg, in whatever order they are written", (): void => {
    const [a, b] = [comes("a", 2), comes("b", 2)];
    const follow = [goes("one", "box", atMoment("a", 1), 2), goes("two", "other", atMoment("b", 1), -2)];
    const [first, second] = [playInLegs(stage([a, b, ...follow])), playInLegs(stage([b, a, ...follow]))];
    assert.deepEqual(first.legs, second.legs);
    assert.deepEqual(first.legs[1]!.bodies, ["box", "other"]);
    for (const body of ["cart", "box", "other"]) assert.deepEqual(entriesOf(first, body), entriesOf(second, body));
  });

  test("ten events that each wait for the one before make eleven legs", (): void => {
    const names: readonly string[] = Array.from({ length: 10 }, (_, index) => `event ${index}`);
    const played: Played = playInLegs(stage(names.map((id, index) => comes(id, 0.35 * (index + 1), names[index - 1]))));
    assert.equal(played.legs.length, 11);
    assert.ok(played.legs.every(({ second }, index) => index === 0 || second > played.legs[index - 1]!.second));
    // Nothing follows on them, so nobody begins anew.
    assert.deepEqual(played.legs.slice(1).map(({ bodies }) => bodies), names.map(() => []));
    assert.deepEqual(played.played.movement.pieces, plain.played.movement.pieces);
  });

  test("a choice takes its group when its moment comes, and nothing of it happens before", (): void => {
    const choice: IAutoMovieStagingStatement = {
      type: "choice", id: "chooses", at: atMoment("half"),
      groups: [
        { id: "far", when: beyond(1), statements: [goes("reaches", "box", atMoment("half", 1), 2)] },
        { id: "near", statements: [goes("stays", "other", atMoment("half", 1), 0)] },
      ],
    };
    const played: Played = playInLegs(stage([choice]));
    assert.deepEqual(played.legs.slice(1), [{ second: 2, bodies: ["box"] }]);
    assert.deepEqual(upTo(played, "box", 2), upTo(plain, "box", 2));
    near(readX(played, "box", 3), 2, 1e-4, "the place of the taken group");
    assert.deepEqual(entriesOf(played, "other"), entriesOf(plain, "other"));
  });

  test("what an event calls off is played up to it as if it were not called off", (): void => {
    const statements = (until: string | null): readonly IAutoMovieStagingStatement[] => [
      ...half,
      {
        type: "group", id: "called", statements: [goes("reaches", "box", atMoment("end"), 3)],
        ...(until === null ? {} : { until: atMoment(until) }),
      },
    ];
    const [whole, cut] = [playInLegs(stage(statements(null))), playInLegs(stage(statements("half way")))];
    assert.deepEqual(upTo(cut, "box", event), upTo(whole, "box", event));
    assert.deepEqual(cut.legs[1]!.bodies, ["box"]);
  });

  test("preparePlannedHorizon scans static choices/cycles/durations once per leg while playLegs still re-evaluates dynamic events per step (Rank #5)", (): void => {
    const choice: IAutoMovieStagingStatement = {
      type: "choice",
      id: "chooses",
      at: atMoment("half"),
      groups: [
        { id: "far", when: beyond(1), statements: [goes("reaches", "box", atMoment("half", 1), 2)] },
        { id: "near", statements: [goes("stays", "other", atMoment("half", 1), 0)] },
      ],
    };
    const db = createDatabase();
    try {
      const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
      read(db, (context) => {
        const passes = register(context);
        const opened = AutoMovieKinematicsStagingOpening.read({
          passes,
          staging: stage([choice]),
          rig: () => { throw new Error("inline rigs only"); },
        });
        assert.ok(opened.success);
        const baseStaging = opened.value.staging;

        // Wrap static collections with counting getters to prove `preparePlannedHorizon` reads them ONCE
        // across repeated per-step `read()` calls while matching `plannedHorizon` identically.
        let choiceReads: number = 0;
        let cycleReads: number = 0;
        let durationReads: number = 0;
        const instrumented = Object.create(baseStaging) as typeof baseStaging;
        Object.defineProperties(instrumented, {
          choices: { enumerable: true, get() { ++choiceReads; return baseStaging.choices; } },
          cycles: { enumerable: true, get() { ++cycleReads; return baseStaging.cycles; } },
          durations: { enumerable: true, get() { ++durationReads; return baseStaging.durations; } },
        });
        const leg: AutoMovieKinematicsStepPlaying.ILeg = {
          second: -Infinity,
          by: null,
          decided: [],
          passed: new Map(),
          curved: new Map(),
          locks: [],
        };
        const plan = preparePlannedHorizon({ staging: instrumented, leg, horizon: 10 });
        assert.equal(choiceReads, 1);
        assert.equal(cycleReads, 1);
        assert.equal(durationReads, 1);

        const seconds = Float64Array.from(baseStaging.moments, (_, i) => (i === 1 ? 4 : i));
        const timed = {
          staging: baseStaging,
          schedule: { seconds, phases: [] },
        } as unknown as Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging" | "schedule">;

        for (let step: number = 0; step < 10; ++step) {
          const got = plan.read({ timed, cut: null });
          const expected = plannedHorizon({ staging: baseStaging, timed, cut: null, leg, horizon: 10 });
          assert.deepEqual(got, expected);
          assert.equal(got.hasDynamic, false);
        }
        // Zero additional scans of static collections during all 10 per-step reads!
        assert.equal(choiceReads, 1);
        assert.equal(cycleReads, 1);
        assert.equal(durationReads, 1);

        // End-to-end playLegs guard: static choice leg skips draft on repeated `ends` calls,
        // while dynamic event leg still drafts & re-evaluates on every `ends` call.
        for (const [label, stmts, expectDrafts] of [
          ["static-choice", [choice], false],
          ["dynamic-event", [...half, goes("reaches", "box", atMoment("half way", 1), 3)], true],
        ] as const) {
          const currentStage = stage(stmts);
          const declared = AutoMovieKinematicsStagingOpening.read({
            passes,
            staging: currentStage,
            rig: () => { throw new Error("inline rigs only"); },
          });
          assert.ok(declared.success);
          const rigs = Object.fromEntries(declared.value.staging.bodies.map(({ id, rig }) => [id, rig]));
          const readLeg = (
            decided: readonly IAutoMovieResolvedDecision[],
          ): IAutoMovieStagingResult<AutoMovieKinematicsStepPlaying.ILegRead> => {
            if (decided.length === 0) return { success: true, value: declared.value };
            const again = passes.readStaging(`${label}/${decided.length}`, { staging: currentStage, rigs, decided });
            assert.ok(again.success);
            const foundReads = passes.findReads(`${label}/${decided.length}`, { staging: again.value });
            assert.ok(foundReads.success);
            return { success: true, value: { staging: again.value, reads: foundReads.value } };
          };
          let inEnds: boolean = false;
          let endsDrafts: number = 0;
          let extraEndsCalls: number = 0;
          const legResult = playLegs({
            passes,
            read: readLeg,
            play: (asked) =>
              playLeg({
                ...asked,
                ends: (state) => {
                  inEnds = true;
                  try {
                    const first = asked.ends(state);
                    const second = asked.ends(state);
                    const third = asked.ends(state);
                    ++extraEndsCalls;
                    assert.equal(second, first, `${label} repeated ends mismatch`);
                    assert.equal(third, first, `${label} repeated ends mismatch`);
                    return first;
                  } finally {
                    inEnds = false;
                  }
                },
              }),
            write: (t, m, l, end) =>
              AutoMovieKinematicsMovementWriting.write(t, m, { name: currentStage.id, loose: l, ...(end === undefined ? {} : { end }) }),
            draft: (t, m, l, end) => {
              if (inEnds) ++endsDrafts;
              return AutoMovieKinematicsMovementWriting.write(t, m, { name: null, loose: l, ...(end === undefined ? {} : { end }) });
            },
          });
          assert.ok(legResult.success);
          assert.ok(extraEndsCalls > 0);
          if (!expectDrafts) assert.equal(endsDrafts, 0);
          else assert.ok(endsDrafts >= 3);
        }
      });
    } finally {
      db.close();
    }
  });
});
