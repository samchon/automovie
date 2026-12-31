import type {
  AutoMovieResolvedNumbers,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
  IAutoMovieStaging,
  IAutoMovieStagingCycle,
  IAutoMovieStagingRelation,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { statementInterval } from "../least-work/statementInterval";
import type { ITimed } from "../leg-solving/ITimed";
import { activeTimes } from "../condition-judging/activeTimes";
import { readStaged } from "../test/readStaged";
import { refuseStaged } from "../test/refuseStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atEdge } from "../test/trial/atEdge";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { resolveStatement } from "./resolveStatement";

type Exclusion = IAutoMovieStagingRelation.IExclusion;

/** Two blocks, of which the second one is the foot that a contact holds. */
function stageBlocks(statements: readonly IAutoMovieStagingStatement[]): IAutoMovieStaging {
  const block = (id: string, x: number) => placeBody(
    id,
    createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] }),
    { place: { position: { x, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } },
    true,
  );
  return {
    ...TRIAL_SETTING, id: "parts", end: atMoment("last"), bodies: [block("floor", 0), block("foot", 1)],
    statements: [momentAt("first", 0), momentAt("last", 4), ...statements],
  };
}

function contact(
  id: string,
  from: IAutoMovieInstantReference,
  to: IAutoMovieInstantReference | null,
  more: Partial<IAutoMovieStagingRelation> = {},
): IAutoMovieStagingRelation {
  return { ...meetAt(id, spanOf(from, to), onBody("floor"), onBody("foot")), ...more };
}

function without(from: IAutoMovieInstantReference, to: IAutoMovieInstantReference | null, more: Partial<Exclusion> = {}): Exclusion {
  return { type: "interval", from, to, ...more };
}

/** The times in which contacts hold, the earliest first, with how each of them begins and ends. */
function touchesOf({ staging, schedule }: ITimed): readonly ITouch[] {
  return staging.statements.flatMap((one): readonly ITouch[] => {
    const during: IAutoMovieMotionInterval | null = one.statement.type === "relation"
      ? statementInterval(one, schedule)
      : null;
    if (during === null || one.statement.type !== "relation") return [];
    const { begin, end } = one.statement;
    return [{ ...during, begins: begin, ends: end }];
  }).sort((a, b) => a.start - b.start);
}

function times(timed: ITimed): readonly (readonly [number, number])[] {
  return touchesOf(timed).map(({ start, end }) => [start, end]);
}

function numberOf({ staging }: Pick<ITimed, "staging">, name: string): number {
  return staging.statements.findIndex(({ address }) => address.path.join("/") === name);
}

function secondOf(timed: ITimed, name: string): number {
  return timed.schedule.seconds[timed.staging.statements[numberOf(timed, name)]!.from]!;
}

/** Contacts from 0.5 to 3.5 s with exclusions of these seconds. */
function cutAt(
  spans: readonly (readonly [number, number | null])[],
  ...others: readonly IAutoMovieStagingStatement[]
): IAutoMovieStaging {
  return stageBlocks([
    momentAt("down", 0.5), momentAt("up", 3.5),
    ...spans.flatMap(([from, to], index): readonly IAutoMovieStagingStatement[] => [
      momentAt(`off${index}`, from), ...(to === null ? [] : [momentAt(`on${index}`, to)]),
    ]),
    contact("stands", atMoment("down"), atMoment("up"), {
      except: spans.map(([, to], index) => without(atMoment(`off${index}`), to === null ? null : atMoment(`on${index}`))),
    }),
    ...others,
  ]);
}

describe("A relation with exclusions", (): void => {
  test("one foot lifted in each of three passes touches as it does with a contact for each time between them", (): void => {
    const swings = (members: IAutoMovieStagingCycle["members"][number]["statements"]): IAutoMovieStagingCycle => ({
      type: "cycle", id: "steps", from: atMoment("first"), until: { type: "passes", count: 3 }, period: { least: 1, most: 1 },
      members: [{
        phase: 0,
        statements: [
          { type: "instant", id: "lift", bounds: [{ after: atEdge("steps", "begin"), least: 0.25, most: 0.25 }] },
          { type: "instant", id: "land", bounds: [{ after: atMoment("lift"), least: 0.5, most: 0.5 }] },
          ...members,
        ],
      }],
    });
    const named = (id: string, pass: number): AutoMovieResolvedNumbers<IAutoMovieInstantReference> => ({ type: "instant", id, pass });
    const leaves = { over: 0, speed: 0.5 } as const;
    const lands = { over: 0, speed: 0.25 } as const;
    const cut: ITimed = timeStaging(stageBlocks([
      swings([]),
      contact("stands", atMoment("first"), atMoment("last"), {
        except: [0, 1, 2].map((pass) => without(named("lift", pass), named("land", pass), { end: leaves, begin: lands })),
      }),
    ]));
    const split: ITimed = timeStaging(stageBlocks([
      swings([]),
      contact("stand0", atMoment("first"), named("lift", 0), { end: leaves }),
      contact("stand1", named("land", 0), named("lift", 1), { begin: lands, end: leaves }),
      contact("stand2", named("land", 1), named("lift", 2), { begin: lands, end: leaves }),
      contact("stand3", named("land", 2), atMoment("last"), { begin: lands }),
    ]));
    assert.deepEqual(times(cut), [[0, 0.25], [0.75, 1.25], [1.75, 2.25], [2.75, 4]]);
    assert.deepEqual(touchesOf(cut), touchesOf(split));
    // Everything that a contact was read into is equal too, but for its names and moments.
    const plain = ({ staging }: ITimed) => staging.statements
      .filter(({ statement }) => statement.type === "relation")
      .map(({ frames, rank, sets, bodies }) => ({ frames, rank, sets, bodies }));
    assert.deepEqual(plain(cut), plain(split));
  });

  test.each<readonly [string, readonly (readonly [number, number | null])[], readonly (readonly [number, number])[]]>([
    ["none", [], [[0.5, 3.5]]],
    ["one inside", [[1, 2]], [[0.5, 1], [2, 3.5]]],
    ["one over the begin", [[0.25, 1]], [[1, 3.5]]],
    ["one from the begin on", [[0.5, 1]], [[1, 3.5]]],
    ["one to the end", [[3, 3.5]], [[0.5, 3]]],
    ["one without an end", [[3, null]], [[0.5, 3]]],
    ["one over all", [[0.25, 3.75]], []],
    ["one behind the end", [[3.6, 3.75]], [[0.5, 3.5]]],
    ["two that meet", [[1, 1.5], [1.5, 2]], [[0.5, 1], [2, 3.5]]],
    ["two that overlap", [[1, 1.75], [1.5, 2]], [[0.5, 1], [2, 3.5]]],
    ["two apart", [[1, 1.5], [2, 2.5]], [[0.5, 1], [1.5, 2], [2.5, 3.5]]],
  ])("%s leaves the times that are not excluded", (_, spans, expected): void => {
    const timed: ITimed = timeStaging(cutAt(spans, {
      type: "instant", id: "after", bounds: [{ after: atEdge("stands", "end"), least: 0.125, most: 0.125 }],
    }));
    assert.deepEqual(times(timed), expected);
    assert.deepEqual(
      activeTimes(timed, numberOf(timed, "stands")).map(({ start, end }) => [start, end]),
      expected,
    );
    // The end of the relation stays the end of its `during`.
    assert.equal(secondOf(timed, "after"), 3.625);
  });

  test("an exclusion that ends before an earlier one is told at its end", (): void => {
    const [error] = refuseStaged(readStaged(cutAt([[2, 3], [1, 1.5]])));
    assert.equal(error!.kind, "conflict");
    assert.deepEqual(error!.segments.slice(-3), ["except", 1, "to"]);
  });

  test("a call ends the relation and what waits for its end, whether it holds then or not", (): void => {
    const called = (second: number): ITimed => timeStaging(stageBlocks([
      momentAt("stop", second), momentAt("down", 0.5), momentAt("off", 1), momentAt("on", 2),
      {
        type: "group", id: "act", until: atMoment("stop"),
        statements: [contact("stands", atMoment("../down"), null, { except: [without(atMoment("../off"), atMoment("../on"))] })],
      },
      { type: "instant", id: "after", bounds: [{ after: atEdge("act/stands", "end"), least: 0.125, most: 0.125 }] },
    ]));
    // Without the call `after` lies behind the end of the staging, so the bounds contradict each other.
    assert.deepEqual(times(called(0.75)), [[0.5, 0.75]]);
    assert.deepEqual(times(called(1.5)), [[0.5, 1]]);
    assert.deepEqual(times(called(3)), [[0.5, 1], [2, 3]]);
    for (const second of [0.75, 1.5, 3]) assert.equal(secondOf(called(second), "after"), second + 0.125);
  });

  test("a statement that is read later finds the relation, its edges and what stands behind it", (): void => {
    const timed: ITimed = timeStaging(cutAt([[1, 1.5], [2, 2.5]], contact("other", atMoment("down"), atMoment("up"))));
    const { staging } = timed;
    const { value } = resolveStatement({
      staging,
      statement: { type: "condition", id: "asks", that: { type: "active", statement: "other" }, when: { type: "interval", from: atEdge("stands", "begin"), to: atEdge("stands", "end") } },
    });
    assert.deepEqual(Array.from(value!.statements), [numberOf(timed, "other")]);
    const [begin, end] = [value!.from, value!.to].map((moment) => timed.schedule.seconds[moment]);
    assert.deepEqual([begin, end], [0.5, 3.5]);
    const refused = refuseStaged(resolveStatement({
      staging, statement: contact("more", atMoment("down"), atMoment("up"), { except: [without(atMoment("off0"), atMoment("on0"))] }),
    }));
    assert.deepEqual(refused.map(({ kind, segments }) => [kind, segments.at(-1)]), [["unsupported", "except"]]);
  });
});

describe("Exclusions that come every pass of a cycle", (): void => {
  /** Three passes of one second, in which `lift` is 0.25 s and `land` 0.75 s behind the begin. */
  const STEPS: IAutoMovieStagingCycle = {
    type: "cycle", id: "steps", from: atMoment("first"), until: { type: "passes", count: 3 }, period: { least: 1, most: 1 },
    members: [{
      phase: 0,
      statements: [
        { type: "instant", id: "lift", bounds: [{ after: atEdge("steps", "begin"), least: 0.25, most: 0.25 }] },
        { type: "instant", id: "land", bounds: [{ after: atMoment("lift"), least: 0.5, most: 0.5 }] },
      ],
    }],
  };
  const every = (from: IAutoMovieInstantReference, to: IAutoMovieInstantReference, more: Partial<Exclusion> = {}): Exclusion =>
    without(from, to, { every: "steps", ...more });
  const later = (id: string, passes: number): IAutoMovieInstantReference => ({ type: "instant", id, later: passes });
  const stands = (except: readonly Exclusion[]): ITimed =>
    timeStaging(stageBlocks([contact("stands", atMoment("first"), atMoment("last"), { except }), STEPS]));

  test("one stated lift is read as the three that are listed for the passes, also before the cycle is stated", (): void => {
    const leaves = { over: 0, speed: 0.5 } as const;
    const lands = { over: 0, speed: 0.25 } as const;
    const once: ITimed = stands([every(atMoment("lift"), atMoment("land"), { end: leaves, begin: lands })]);
    const listed: ITimed = stands([0, 1, 2].map((pass) =>
      without({ type: "instant", id: "lift", pass }, { type: "instant", id: "land", pass }, { end: leaves, begin: lands })));
    assert.deepEqual(times(once), [[0, 0.25], [0.75, 1.25], [1.75, 2.25], [2.75, 4]]);
    assert.deepEqual(touchesOf(once), touchesOf(listed));
    assert.deepEqual(once.staging.statements.map(({ address }) => address), listed.staging.statements.map(({ address }) => address));
  });

  test("two of one pass take turns with each other from pass to pass", (): void => {
    // An exclusion that ends before an earlier one is refused, so another order cannot pass.
    assert.deepEqual(times(stands([
      every(atMoment("lift"), atMoment("lift", 0.125)),
      every(atMoment("land"), atMoment("land", 0.125)),
    ])), [[0, 0.25], [0.375, 0.75], [0.875, 1.25], [1.375, 1.75], [1.875, 2.25], [2.375, 2.75], [2.875, 4]]);
  });

  test.each<readonly [string, Exclusion, readonly (readonly [number, number])[]]>([
    ["behind the last pass is the end of the cycle", every(atMoment("land"), later("lift", 1)), [[0, 0.75], [1.25, 1.75], [2.25, 2.75], [3, 4]]],
    ["before the first pass is its begin", every(later("land", -1), atMoment("lift")), [[0.25, 0.75], [1.25, 1.75], [2.25, 4]]],
    ["with a number is the same every time", every({ type: "instant", id: "lift", pass: 1 }, { type: "instant", id: "land", pass: 1 }), [[0, 1.25], [1.75, 4]]],
    ["outside the cycle is the same every time", every(atMoment("first"), atMoment("first", 0.5)), [[0.5, 4]]],
  ])("a moment %s", (_, exclusion, expected): void => {
    assert.deepEqual(times(stands([exclusion])), expected);
  });

  test("a name that leads to no cycle is told at the stated exclusion", (): void => {
    const [error] = refuseStaged(readStaged(stageBlocks([
      contact("stands", atMoment("first"), atMoment("last"), {
        except: [without(atMoment("first"), atMoment("first", 1)), without(atMoment("first"), atMoment("first", 2), { every: "last" })],
      }),
    ])));
    assert.equal(error!.kind, "reference");
    assert.deepEqual(error!.segments.slice(-3), ["except", 1, "every"]);
  });
});

describe("What stands beside the passes of a cycle", (): void => {
  const PHASES: readonly number[] = [0, 0.25, 0.5, 0.75];
  const foot = (id: string, side: "begin" | "end"): IAutoMovieInstantReference => side === "begin" ? atMoment(id) : atEdge("walk", "end");

  function walk(phases: readonly number[], count: number, isBeside: boolean): IAutoMovieStaging {
    return stageBlocks([{
      type: "cycle", id: "walk", from: atMoment("first"), until: { type: "passes", count }, period: { least: 1, most: 1 },
      members: phases.map((phase, index) => ({
        phase,
        statements: [
          { type: "instant", id: `land${index}`, bounds: [{ after: atEdge("walk", "begin"), least: 0.5, most: 0.5 }] },
          contact(`stand${index}`, foot(`land${index}`, "begin"), foot("", "end")),
        ],
        ...(isBeside
          ? {
              before: [contact(`early${index}`, atEdge("walk", "begin"), atEdge("walk", "end"))],
              after: [contact(`late${index}`, atEdge("walk", "begin"), atEdge("walk", "end"))],
            }
          : {}),
      })),
    }]);
  }

  /** The times of one foot, from the last part of the names of its contacts. */
  function standsOf(timed: ITimed, index: number): readonly (readonly [number, number])[] {
    return timed.staging.statements
      .filter(({ address, statement }: IAutoMovieResolvedStatement) => statement.type === "relation" && address.path.at(-1)!.endsWith(String(index)))
      .flatMap((one): readonly (readonly [number, number])[] => {
        const during: IAutoMovieMotionInterval | null = statementInterval(one, timed.schedule);
        return during === null ? [] : [[during.start, during.end]];
      })
      .sort(([a], [b]) => a - b);
  }

  test.each([1, 2])("four feet stand before their first and behind their last swing in %i passes", (count: number): void => {
    const timed: ITimed = timeStaging(walk(PHASES, count, true));
    const over: number = count + 0.75;
    PHASES.forEach((phase, index): void => {
      const passes = Array.from({ length: count }, (_, pass) => [phase + pass + 0.5, phase + pass + 1] as const);
      assert.deepEqual(standsOf(timed, index), [
        ...(phase === 0 ? [] : [[0, phase]]),
        ...passes,
        ...(phase + count === over ? [] : [[phase + count, over]]),
      ]);
    });
    // Without them the feet hang in the air there, which is what the lists are for.
    const plain: ITimed = timeStaging(walk(PHASES, count, false));
    assert.equal(standsOf(plain, 1)[0]![0], 0.75);
  });

  test("members of one phase leave no time beside the passes", (): void => {
    const [beside, plain] = [true, false].map((one) => timeStaging(walk([0, 0], 2, one)));
    assert.deepEqual(times(beside!), times(plain!));
  });

  test("a place before the passes is that of the first pass and one behind them that of the last", (): void => {
    const held: IAutoMovieFrameReference = { type: "held", frame: onBody("floor"), at: atMoment("first") };
    const wish = (id: string): IAutoMovieStagingStatement => ({
      type: "goal", id, when: { type: "moment", at: atEdge("walk", "begin") }, aim: { type: "frame", frame: onBody("foot"), in: held },
    });
    const { staging } = timeStaging(stageBlocks([{
      type: "cycle", id: "walk", from: atMoment("first"), until: { type: "passes", count: 3 }, period: { least: 1, most: 1 },
      shift: { in: held, by: { position: { x: 0, y: 0, z: 0.25 }, rotation: TRIAL_ORIGIN.rotation } },
      members: [0, 0.5].map((phase, index) => ({
        phase, statements: [wish(`in${index}`)], before: [wish(`early${index}`)], after: [wish(`late${index}`)],
      })),
    }]));
    const offsets = (id: string): readonly number[] => staging.statements
      .filter(({ address }) => address.path.at(-1) === id)
      .flatMap(({ frames }) => frames.flatMap((frame) => frame.type === "derived"
        ? [frame.rule.type === "offset" ? frame.rule.by.position.z : 0]
        : []));
    assert.deepEqual(["early1", "in1", "late0"].map(offsets), [[0], [0, 0.25, 0.5], [0.5]]);
  });

  test("nothing outside and no pass can name what stands beside the passes", (): void => {
    const asks = (statement: string, more: object = {}): IAutoMovieStaging => {
      const staging: IAutoMovieStaging = walk(PHASES, 2, true);
      return {
        ...staging,
        statements: [...staging.statements, { type: "instant", id: "after", bounds: [{ after: { ...atEdge(statement, "end"), ...more }, least: 0 }] }],
      };
    };
    for (const pass of [0, 1, -1, -2])
      assert.deepEqual(refuseStaged(readStaged(asks("early1", { pass }))).map(({ kind }) => kind), ["reference"]);
    assert.deepEqual(refuseStaged(readStaged(asks("late1"))).map(({ kind }) => kind), ["reference"]);
  });
});

/** One time in which a contact holds. */
interface ITouch {
  readonly start: number;
  readonly end: number;
  readonly begins: unknown;
  readonly ends: unknown;
}
