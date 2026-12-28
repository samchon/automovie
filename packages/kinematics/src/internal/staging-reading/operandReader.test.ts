import type {
  IAutoMovieInstantReference,
  IAutoMovieNumberDrawn,
  IAutoMovieNumberTable,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingManner,
  IAutoMovieStagingNumber,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ITimed } from "../leg-solving/ITimed";
import { acceptStaged } from "../test/acceptStaged";
import { readStaged } from "../test/readStaged";
import { refuseStaged } from "../test/refuseStaged";
import { stageSixLegged } from "../test/stageSixLegged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { resolveStatement } from "./resolveStatement";

/** From `least` without haste to `most` in full haste. */
const byHaste = (least: number, most: number): IAutoMovieNumberTable => ({
  type: "table", by: "haste", rows: [{ at: 0, value: least }, { at: 1, value: most }],
});

const DRAWN: IAutoMovieNumberDrawn = { type: "drawn", law: "even", mean: 0.5, deviation: 0.2, per: "occurrence" };

/** The haste of what is named, and the seed of its draws. */
const manner = (value: number, ...of: readonly string[]): IAutoMovieStagingManner => ({
  type: "manner", id: "manner", body: "box", during: spanOf(atMoment("begin")), of, values: [{ name: "haste", value }], seed: 7,
});

const after = (offset: IAutoMovieStagingNumber): IAutoMovieInstantReference => ({ type: "instant", id: "begin", offset });

const mark = (id: string, ...moments: readonly IAutoMovieInstantReference[]): IAutoMovieStagingStatement => ({
  type: "instant", id, bounds: moments.map((moment) => ({ after: moment, least: 0, most: 0 })),
});

const secondOf = ({ staging, schedule }: ITimed, id: string): number =>
  schedule.seconds[staging.statements.find(({ statement }) => statement.id === id)!.from]!;

const last = (added: readonly IAutoMovieStagingStatement[]): IAutoMovieResolvedStatement["statement"] =>
  acceptStaged(readStaged(createDrive(added))).statements.at(-1)!.statement;

describe("A number inside a moment", (): void => {
  test("follows the value of a manner as an offset, a share and a total", (): void => {
    const share: IAutoMovieInstantReference = {
      type: "between", from: atMoment("begin"), to: atMoment("half"), share: byHaste(0.2, 0.6), of: byHaste(1, 2),
    };
    for (const [haste, offset, part] of [[0, 0.4, 0.4], [0.5, 0.6, 2 * 0.4 / 1.5], [1, 0.8, 0.6]] as const)
      withTimed(createDrive([
        mark("late", after(byHaste(0.4, 0.8))), mark("part", share), manner(haste, "late", "part"),
      ]), (timed) => {
        near(secondOf(timed, "late"), offset, 1e-12, "seconds after the begin");
        near(secondOf(timed, "part"), part, 1e-12, "a share of two seconds");
      });
  });

  test("is drawn once for all fields that name the moment", (): void => {
    withTimed(createDrive([mark("late", after(DRAWN), after(DRAWN)), manner(0, "late")]), (timed) => {
      const second: number = secondOf(timed, "late");
      assert.ok(Math.abs(second - 0.5) <= 0.2 && second !== 0.5, `${second}`);
    });
  });

  test("is read from its table once, however many readers ask for the moment", (): void => {
    let reads: number = 0;
    const counted: IAutoMovieNumberTable = {
      ...byHaste(0.4, 0.8),
      get rows() {
        ++reads;
        return byHaste(0.4, 0.8).rows;
      },
    };
    const goal = (id: string): IAutoMovieStagingStatement => ({
      type: "goal", id, when: { type: "moment", at: { type: "edge", statement: "waits", side: "begin" } },
      aim: { type: "frame", frame: onBody("box"), in: TRIAL_WORLD },
    });
    acceptStaged(readStaged(createDrive([
      { type: "condition", id: "waits", when: { type: "moment", at: after(counted) }, that: { type: "active", statement: "drives" } },
      ...["a", "b", "c", "d"].map(goal), manner(0.5, "waits"),
    ])));
    assert.equal(reads, 1);
  });

  test("without a value is told at its own place and nothing beside it is", (): void => {
    const errors = refuseStaged(readStaged(createDrive([mark("late", after(byHaste(0.4, 0.8)))])));
    assert.deepEqual(errors.map(({ kind, segments }) => [kind, segments]), [
      ["missing", ["statements", 4, "bounds", 0, "after", "offset", "by"]],
    ]);
  });

  test("leaves the moment open where the text alone tells the order", (): void => {
    const during = spanOf(after({ ...byHaste(0.1, 0.2), otherwise: 0.1 }));
    const result = readStaged(createDrive([
      mark("late", { type: "instant", id: "half", offset: byHaste(0.4, 0.8) }), { ...manner(0, "late"), during },
    ]));
    assert.ok(result.success);
    assert.ok(result.warnings);
    assert.deepEqual(result.warnings.map(({ kind, segments }) => [kind, segments]), [
      ["ambiguous", ["statements", 5, "during"]],
    ]);
    assert.ok(result.value.statements.some(({ statement }) => statement.id === "late"));
  });

  test("confirms a single manner within an undecided choice using that trial's bounds", (): void => {
    const read = (start: number) => readStaged(createDrive([{
      type: "choice", id: "which", at: atMoment("begin"),
      groups: [{
        id: "first", when: {
          type: "within", measure: { type: "distance", from: TRIAL_WORLD, to: onBody("box") },
          within: { most: 1 },
        },
        statements: [
          mark("late", { type: "instant", id: "half", offset: byHaste(0.4, 0.8) }),
          { ...manner(0, "late"), during: spanOf(after({ ...byHaste(start, start + 0.1), otherwise: start })) },
        ],
      }, { id: "other", statements: [] }],
    }]));
    const inside = read(0.1);
    const outside = read(2.5);
    if (!inside.success) assert.fail(JSON.stringify(inside.errors));
    assert.deepEqual(inside.warnings?.filter(({ kind }) => kind === "ambiguous").map(({ segments }) => segments), [
      ["statements", 4, "groups", 0, "statements", 1, "during"],
    ]);
    assert.equal(outside.success, false);
    assert.ok(outside.errors.some(({ reason }) => reason.includes("does not count")));
  });

  test("names a dyadic table moment by its exact offset", (): void => {
    withTimed(createDrive([mark("dyadic", after(byHaste(0.25, 0.75))), manner(0.5, "dyadic")]), ({ staging, schedule }) => {
      const exact = resolveStatement({
        staging,
        statement: { type: "condition", id: "asksDyadic", when: { type: "moment", at: after(0.5) }, that: { type: "active", statement: "drives" } },
      });
      assert.equal(exact.success, true);
      near(schedule.seconds[exact.value.from]!, 0.5, 1e-12, "exact dyadic moment");
    });
  });

  test("names the same moment for a statement that is read later", (): void => {
    withTimed(createDrive([mark("late", after(byHaste(0.4, 0.8))), manner(0.5, "late")]), ({ staging, schedule }) => {
      const interpolated = resolveStatement({
        staging,
        statement: { type: "condition", id: "asks", when: { type: "moment", at: after(0.6) }, that: { type: "active", statement: "drives" } },
      });
      assert.ok(interpolated.success);
      const original = staging.durations.find(({ statement }) => statement?.path[0] === "late");
      assert.ok(original);
      assert.equal(interpolated.value.from, original.from);
      assert.equal(interpolated.value.to, original.from);
      near(schedule.seconds[interpolated.value.from]!, 0.6, 1e-12, "the moment that the table made");
      const absent = resolveStatement({
        staging,
        statement: { type: "condition", id: "asksMissing", when: { type: "moment", at: after(0.61) }, that: { type: "active", statement: "drives" } },
      });
      assert.equal(absent.success, false);
      assert.ok(absent.errors.some(({ kind }) => kind === "reference"));
    });
  });

  test("keeps both rounding ties in either declaration order and rejects competing moments", (): void => {
    const ask = (staging: ITimed["staging"], offset: number) => resolveStatement({
      staging,
      statement: { type: "condition", id: "asks", when: { type: "moment", at: after(offset) }, that: { type: "active", statement: "drives" } },
    });
    const results = [false, true].map((reverse) => {
      const read = (left: number, middle: number, right: number, exact: boolean) => {
        const first = mark("a", after(byHaste(left, middle)));
        const second = mark("b", after(byHaste(middle, right)));
        return acceptStaged(readStaged(createDrive([
          ...reverse ? [second, first] : [first, second],
          ...exact ? [mark("literal", after(middle))] : [],
          manner(0.5, "a", "b"),
        ])));
      };
      const one = read(0.6, 0.6000000000000001, 0.6000000000000002, false);
      const original = acceptStaged(ask(one, 0.6000000000000001)).from;
      const competing = ask(read(0.5999999999999999, 0.6, 0.6000000000000001, false), 0.6);
      const three = read(0.5999999999999999, 0.6, 0.6000000000000001, true);
      const literal = acceptStaged(ask(three, 0.6)).from;
      assert.notEqual(literal, acceptStaged(ask(three, 0.5999999999999999)).from);
      assert.notEqual(literal, acceptStaged(ask(three, 0.6000000000000001)).from);
      return [
        ...[0.6, 0.6000000000000002].map((offset) => {
          const result = ask(one, offset);
          return result.success && result.value.from === original && result.value.to === original;
        }),
        !competing.success && competing.errors.some(({ kind }) => kind === "ambiguous"),
      ];
    });
    assert.deepEqual(results, [[true, true, true], [true, true, true]]);
  });

  test("rejects a final addition tie when the original rows give a unique nearest offset", (): void => {
    const staging = acceptStaged(readStaged(createDrive([
      mark("quarter", after(byHaste(2 ** -54, 1))), manner(0.5, "quarter"),
    ])));
    const ask = (offset: number) => resolveStatement({
      staging,
      statement: { type: "condition", id: "asks", when: { type: "moment", at: after(offset) }, that: { type: "active", statement: "drives" } },
    });
    assert.ok(ask(0.5).success);
    const other = ask(0.5000000000000001);
    assert.equal(other.success, false);
    assert.ok(other.errors.some(({ kind }) => kind === "reference"));
  });

  test("prefers exact offsets and never merges nearby authored moments", (): void => {
    const ask = (staging: ITimed["staging"], offset: number) => resolveStatement({
      staging,
      statement: { type: "condition", id: "asks", when: { type: "moment", at: after(offset) }, that: { type: "active", statement: "drives" } },
    });
    const literal = mark("literal", after(0.6000000000000001));
    const plain = acceptStaged(readStaged(createDrive([literal])));
    const missing = ask(plain, 0.6);
    assert.equal(missing.success, false);
    assert.ok(missing.errors.some(({ kind }) => kind === "reference"));
    const timed = acceptStaged(readStaged(createDrive([
      mark("tabled", after(byHaste(0.8, 1.6))), manner(0.5, "tabled"),
    ])));
    assert.equal(acceptStaged(ask(timed, 1.2)).from, acceptStaged(ask(timed, 1.2000000000000002)).from);
    const both = acceptStaged(readStaged(createDrive([
      mark("tabled", after(byHaste(0.4, 0.8))), mark("exact", after(0.6)), manner(0.5, "tabled"),
    ])));
    const exact = acceptStaged(ask(both, 0.6));
    const calculated = acceptStaged(ask(both, 0.6000000000000001));
    assert.notEqual(exact.from, calculated.from);
    assert.ok(both.durations.some(({ least, to }) => to === exact.from && least === 0.6));
  });

  test("canonicalizes property order and reads sibling table once for mixed drawn share and table of", (): void => {
    const firstOrder: IAutoMovieInstantReference = { type: "instant", id: "begin", offset: DRAWN };
    const reordered: IAutoMovieInstantReference = { offset: { per: "occurrence", deviation: 0.2, mean: 0.5, law: "even", type: "drawn" }, id: "begin", type: "instant" };
    withTimed(createDrive([mark("same", firstOrder, reordered), manner(0, "same")]), (timed) => {
      const second: number = secondOf(timed, "same");
      assert.ok(Math.abs(second - 0.5) <= 0.2 && second !== 0.5, `${second}`);
      const sameStmt = timed.staging.statements.find(({ statement }) => statement.id === "same")!;
      const sameDurations = timed.staging.durations.filter(({ statement }) => statement?.path[0] === "same");
      assert.equal(sameDurations.length, 2);
      assert.equal(sameDurations[0]!.from, sameDurations[1]!.from, "reordered properties share the exact same drawn moment");
      assert.equal(sameStmt.from, sameDurations[0]!.to);
    });

    let reads: number = 0;
    const countedOf: IAutoMovieNumberTable = {
      ...byHaste(1, 2),
      get rows() {
        ++reads;
        return byHaste(1, 2).rows;
      },
    };
    const mixed: IAutoMovieInstantReference = {
      type: "between", from: atMoment("begin"), to: atMoment("half"), share: DRAWN, of: countedOf,
    };
    const mixedResolved = acceptStaged(readStaged(createDrive([mark("mixed", mixed), manner(0.5, "mixed")])));
    assert.ok(mixedResolved.statements.some(({ statement }) => statement.id === "mixed"));
    assert.equal(reads, 1);
  });

  test("evaluates between with passed cycle and rejects zero or negative table total", (): void => {
    const edge = (side: "begin" | "end"): IAutoMovieInstantReference => ({ type: "edge", statement: "loop", side });
    withTimed(stageSixLegged([
      momentAt("start", 0),
      {
        type: "manner", id: "m", body: "walker", during: spanOf(atMoment("start")), of: ["loop"],
        values: [{ name: "haste", value: 0.5 }], seed: 7,
      },
      {
        type: "cycle", id: "loop", from: atMoment("start"), until: { type: "passes", count: 3 },
        period: { least: 1, most: 1 },
        members: [{
          phase: 0,
          statements: [
            mark("beyond", {
              type: "between", from: edge("begin"), to: edge("end"), passed: "cycle",
              share: byHaste(1, 2), of: byHaste(1, 1),
            }),
          ],
        }],
      },
    ]), ({ staging, schedule }) => {
      const times = staging.statements.filter(({ statement }) => statement.id === "beyond")
        .map(({ from }) => schedule.seconds[from]!);
      assert.equal(times.length, 3);
      for (const [pass, expected] of [[0, 1.5], [1, 2.5], [2, 3]] as const)
        near(times[pass]!, expected, 1e-12, `passed cycle pass ${pass}`);
    });

    for (const badOf of [0, -1] as const) {
      const errors = refuseStaged(readStaged(createDrive([
        mark("badTotal", {
          type: "between", from: atMoment("begin"), to: atMoment("half"),
          share: byHaste(0.2, 0.4), of: byHaste(badOf, badOf),
        }),
        manner(0.5, "badTotal"),
      ])));
      assert.ok(errors.some(({ kind, segments }) => kind === "range" && segments.at(-1) === "of"), `expected range error for of=${badOf}`);
    }
  });
});

describe("A number inside a frame, a rotation or a vector", (): void => {
  test("adds a measured displacement along the authored direction to independent axes", (): void => {
    const shift = { y: 2, along: { direction: { x: 3, y: 0, z: -4 }, distance: byHaste(4, 6) } };
    const push = last([manner(0.5, "push"), {
      type: "influence", id: "push", when: spanOf(atMoment("begin")),
      law: {
        type: "force", in: TRIAL_WORLD, force: { x: 1, y: 0, z: 0 },
        at: { type: "offset", from: onBody("box"), by: TRIAL_ORIGIN, shift },
      },
    }]);
    assert.ok(push.type === "influence" && push.law.type === "force" && push.law.at.type === "offset");
    assert.deepEqual(push.law.at.shift, { x: 3, y: 2, z: -4 });
  });

  test("follows the value of a manner", (): void => {
    const push = last([manner(0.5, "push"), {
      type: "influence", id: "push", when: spanOf(atMoment("begin")),
      law: {
        type: "force", in: TRIAL_WORLD, force: { x: byHaste(2, 4), y: 1, z: 0 },
        at: {
          type: "delayed", seconds: byHaste(0.1, 0.3), frame: {
            type: "offset", from: onBody("box"),
            by: { ...TRIAL_ORIGIN, rotation: { x: 0, y: 0, z: 0, w: 1, turns: [{ axis: "y", degrees: byHaste(60, 120) }] } },
          },
        },
      },
    }]);
    assert.ok(push.type === "influence" && push.law.type === "force");
    const { force, at } = push.law;
    assert.deepEqual(force, { x: 3, y: 1, z: 0 });
    assert.ok(at.type === "delayed" && at.frame.type === "offset");
    near(at.seconds, 0.2, 1e-12, "seconds ago");
    near(at.frame.by.rotation.y, Math.SQRT1_2, 1e-12, "a quarter turn");
  });

  test("without a value is told at its own component", (): void => {
    const errors = refuseStaged(readStaged(createDrive([{
      type: "influence", id: "push", when: spanOf(atMoment("begin")),
      law: { type: "force", in: TRIAL_WORLD, at: onBody("box"), force: { x: byHaste(2, 4), y: 1, z: 0 } },
    }])));
    assert.deepEqual(errors.map(({ kind, segments }) => [kind, segments]), [
      ["missing", ["statements", 4, "law", "force", "x", "by"]],
    ]);
  });

  test("resolves widened staging numbers and vectors across additions, influences, relations, goals and paths", (): void => {
    const during = spanOf(atMoment("begin"), atMoment("end"));
    const resolved = acceptStaged(readStaged(createDrive([
      manner(0.5, "decays", "noises", "ties", "fluids", "fields", "impulses", "pathRound", "relEdge", "goalVel"),
      {
        type: "addition", id: "decays", during, ramp: byHaste(0.05, 0.15),
        on: [{ type: "frame", frame: onBody("box"), in: TRIAL_WORLD, move: { x: byHaste(0.1, 0.3), y: 0, z: 0 } }],
        law: { type: "decay", from: atMoment("begin"), frequency: byHaste(1, 3), damping: byHaste(0.2, 0.6), start: "displacement" },
        size: byHaste(0.5, 1.5),
      },
      {
        type: "addition", id: "noises", during, ramp: 0,
        on: [{ type: "frame", frame: onBody("box"), in: TRIAL_WORLD, turn: { x: 0, y: byHaste(2, 6), z: 0 } }],
        law: { type: "noise", seed: 3, frequency: byHaste(1, 5), parts: 2 },
      },
      {
        type: "influence", id: "ties", when: during,
        law: {
          type: "tie", a: onBody("box"), b: onBody("crate"),
          length: byHaste(0.5, 1.5), stretch: byHaste(10, 30), damping: byHaste(1, 3), breaks: byHaste(50, 150),
        },
      },
      {
        type: "influence", id: "fluids", when: during,
        law: {
          type: "fluid", on: { bodies: ["box"] }, surface: TRIAL_WORLD, bounded: true,
          density: byHaste(1, 3), viscosity: byHaste(0.1, 0.3),
          flow: { x: byHaste(2, 6), y: 0, z: 0 },
          shear: { reference: byHaste(1, 3), exponent: byHaste(0.2, 0.4) },
          gusts: { intensity: byHaste(0.2, 0.8), length: byHaste(2, 6), seed: "wind" },
        },
      },
      {
        type: "influence", id: "fields", when: during,
        law: {
          type: "field", on: { bodies: ["box"] }, in: TRIAL_WORLD,
          even: { x: 0, y: byHaste(-2, -6), z: 0 }, central: byHaste(1, 5),
        },
      },
      {
        type: "influence", id: "impulses", when: { type: "moment", at: atMoment("half") },
        law: {
          type: "impulse", at: onBody("box"), in: TRIAL_WORLD,
          impulse: { x: byHaste(1, 3), y: 0, z: 0 }, moment: { x: 0, y: byHaste(0.2, 0.6), z: 0 },
        },
      },
      {
        type: "path", id: "pathRound", during, pace: { type: "eased" },
        course: {
          type: "points", frame: onBody("box"), in: TRIAL_WORLD,
          round: byHaste(0.02, 0.08),
          points: [
            { place: { x: 1, y: 0, z: 0 }, shift: { x: byHaste(0.1, 0.3) }, velocity: { x: 0, y: 0, z: byHaste(0.4, 0.8) } },
            { place: { x: 1, y: 0, z: 2 } },
          ],
          attitude: { type: "free" },
        },
      },
      {
        type: "relation", id: "relEdge", during, a: onBody("cart", "top"), b: onBody("crate", "under"), meet: "surfaces",
        begin: { over: byHaste(0.1, 0.3), clear: byHaste(0.02, 0.06) },
        end: { over: byHaste(0.2, 0.4), clear: byHaste(0.01, 0.05) },
      },
      {
        type: "goal", id: "goalVel", when: { type: "moment", at: atMoment("half") },
        aim: {
          type: "frame", frame: onBody("box"), in: TRIAL_WORLD,
          velocity: { linear: { x: byHaste(1, 3), y: 0, z: 0 }, angular: { x: 0, y: byHaste(10, 30), z: 0 } },
        },
      },
    ])));
    const byId = (id: string) => resolved.statements.find(({ statement }) => statement.id === id)!.statement;

    const decays = byId("decays");
    assert.ok(decays.type === "addition" && decays.law.type === "decay");
    near(decays.law.frequency, 2, 1e-12, "decay frequency");
    near(decays.law.damping, 0.4, 1e-12, "decay damping");

    const noises = byId("noises");
    assert.ok(noises.type === "addition" && noises.law.type === "noise");
    near(noises.law.frequency, 3, 1e-12, "noise frequency");
    assert.equal(noises.law.parts, 2);

    const ties = byId("ties");
    assert.ok(ties.type === "influence" && ties.law.type === "tie");
    near(ties.law.stretch!, 20, 1e-12, "tie stretch");
    near(ties.law.damping!, 2, 1e-12, "tie damping");
    near(ties.law.breaks!, 100, 1e-12, "tie breaks");

    const fluids = byId("fluids");
    assert.ok(fluids.type === "influence" && fluids.law.type === "fluid");
    near(fluids.law.density, 2, 1e-12, "fluid density");
    near(fluids.law.viscosity!, 0.2, 1e-12, "fluid viscosity");
    near(fluids.law.flow!.x, 4, 1e-12, "fluid flow.x");
    near(fluids.law.shear!.reference, 2, 1e-12, "fluid shear.reference");
    near(fluids.law.shear!.exponent, 0.3, 1e-12, "fluid shear.exponent");
    near(fluids.law.gusts!.intensity, 0.5, 1e-12, "fluid gusts.intensity");
    near(fluids.law.gusts!.length, 4, 1e-12, "fluid gusts.length");

    const fields = byId("fields");
    assert.ok(fields.type === "influence" && fields.law.type === "field");
    near(fields.law.even!.y, -4, 1e-12, "field even.y");
    near(fields.law.central!, 3, 1e-12, "field central");

    const impulses = byId("impulses");
    assert.ok(impulses.type === "influence" && impulses.law.type === "impulse");
    near(impulses.law.impulse.x, 2, 1e-12, "impulse.x");
    near(impulses.law.moment!.y, 0.4, 1e-12, "impulse moment.y");

    const pathRound = byId("pathRound");
    assert.ok(pathRound.type === "path" && pathRound.course.type === "points");
    near(pathRound.course.round!, 0.05, 1e-12, "path round");
    near(pathRound.course.points[0]!.place.x, 1.2, 1e-12, "waypoint place with folded shift.x");
    near(pathRound.course.points[0]!.velocity!.z, 0.6, 1e-12, "waypoint velocity.z");

    const relEdge = byId("relEdge");
    assert.ok(relEdge.type === "relation");
    near(relEdge.begin!.over!, 0.2, 1e-12, "relation begin.over");
    near(relEdge.begin!.clear!, 0.04, 1e-12, "relation begin.clear");
    near(relEdge.end!.over!, 0.3, 1e-12, "relation end.over");
    near(relEdge.end!.clear!, 0.03, 1e-12, "relation end.clear");

    const goalVel = byId("goalVel");
    assert.ok(goalVel.type === "goal" && goalVel.aim.type === "frame");
    near(goalVel.aim.velocity!.linear!.x, 2, 1e-12, "goal linear.x");
    near(goalVel.aim.velocity!.angular!.y, 20, 1e-12, "goal angular.y");

    // Addition lag delay on a jointed rig.
    const lagged = acceptStaged(readStaged(stageSixLegged([
      momentAt("start", 0),
      momentAt("done", 2),
      {
        type: "manner", id: "lagManner", body: "walker", during: spanOf(atMoment("start")),
        values: [{ name: "haste", value: 0.5 }],
      },
      {
        type: "addition", id: "lags", during: spanOf(atMoment("start"), atMoment("done")), ramp: 0,
        on: [{ type: "coordinate", coordinate: { body: "walker", of: "upper-1", axis: "turn" }, factor: byHaste(0.5, 1.5), delay: byHaste(0.05, 0.15) }],
        law: { type: "lag", of: { body: "walker", of: "upper-0", axis: "turn" }, delay: byHaste(0.1, 0.3) },
      },
    ]))).statements.find(({ statement }) => statement.id === "lags")!.statement;
    assert.ok(lagged.type === "addition" && lagged.law.type === "lag");
    near(lagged.law.delay, 0.2, 1e-12, "lag delay");
    assert.ok(lagged.on[0]!.type === "coordinate");
    near(lagged.on[0]!.factor!, 1, 1e-12, "addition coordinate factor");
    near(lagged.on[0]!.delay!, 0.1, 1e-12, "addition coordinate delay");
  });
});
