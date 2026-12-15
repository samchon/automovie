import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import type { IAutoMovieCheckLegality, IAutoMovieEvaluateSchedule, IAutoMovieIntent, IAutoMovieMeasureSchedule, IAutoMovieMotionError, IAutoMovieSchedule, IAutoMovieScheduleCue, IAutoMovieScheduleEntry, IAutoMovieScheduleLaws } from "@automovie/interface";
import { describe, test } from "vitest";
import { AutoMovieCoreComposition } from "./AutoMovieCoreComposition";
import { AutoMovieCoreSchedule } from "./AutoMovieCoreSchedule";
import { createScheduleWalk } from "../internal/schedule-placement/createScheduleWalk";
import { findScheduleAnchor } from "../internal/schedule-placement/findScheduleAnchor";

describe("AutoMovieCoreSchedule.prepareAdvanceGrid", (): void => {
  /**
   * `advanceGrid` returns the first grid index after a read one that a movement
   * bound does not certify.
   *
   * Bound: travel(at, j) = j - at, so with margin 5 the indices 1..4 are
   * certified and 5 is the first not.
   *
   * Scenarios:
   *
   * 1. Margin 5 over a grid 0..10 returns 5.
   * 2. Margin 100 certifies the whole grid and returns end + 1 = 11.
   * 3. A margin of 0 certifies nothing and returns at + 1; a read at the grid end
   *    returns at + 1.
   * 4. A bound that is undefined certifies nothing: the next index.
   * 5. From index 4 with margin 2.5 the first uncertified index is 7.
   * 6. A negative bound is refused.
   */
  test("advanceGrid returns the first grid index after a read one that a movement bound does not certify", (): void => {
    function linear(from: number, to: number): number {
      return to - from;
    }
    const advance = AutoMovieCoreSchedule.prepareAdvanceGrid(10, linear);
    const withoutBound = AutoMovieCoreSchedule.prepareAdvanceGrid(
      10,
      () => undefined,
    );
    const negativeBound = AutoMovieCoreSchedule.prepareAdvanceGrid(
      10,
      () => -1,
    );
    assert.deepEqual(advance(0, 5), { success: true, value: 5 }, "first uncertified");
    assert.deepEqual(advance(0, 100), { success: true, value: 11 }, "all certified");
    assert.deepEqual(advance(0, 0), { success: true, value: 1 }, "no margin");
    assert.deepEqual(advance(10, 5), { success: true, value: 11 }, "at the end");
    assert.deepEqual(withoutBound(3, 5), { success: true, value: 4 }, "no bound");
    assert.deepEqual(advance(4, 2.5), { success: true, value: 7 }, "from the middle");
    const refused: ReturnType<typeof negativeBound> = negativeBound(0, 5);
    assert.ok(!refused.success);
    assert.equal(refused.value, 1, "a refused bound still leaves the next index uncertified");
    assert.deepEqual(refused.errors.map(({ kind, path, value }) => [kind, path, value]), [
      ["range", "travel", -1],
    ]);
    assert.match(refused.errors[0]!.reason, /negative/);
  });

  /**
   * The gallop asks steps 1, 2, 4, ... until one fails, then halves the last
   * doubling. With k certified instants after `at`, it asks floor(log2 k) + 2
   * gallop bounds and at most floor(log2 k) halving bounds, one bound for
   * k = 0. Certifying through the grid end asks ceil(log2(end - at)) + 1. The
   * count depends on k alone while the last doubling stays inside the grid, so
   * the instants beyond it cost nothing, and the answer matches a scan of every
   * instant.
   */
  test("asks a logarithmic number of bounds independent of the grid beyond the answer", (): void => {
    let calls: number = 0;
    function travel(from: number, to: number): number {
      ++calls;
      return to - from;
    }
    function scan(at: number, end: number, margin: number): number {
      if (margin <= 0) return at + 1;
      for (let j: number = at + 1; j <= end; ++j)
        if (!(j - at < margin)) return j;
      return end + 1;
    }
    function bound(certified: number): number {
      return certified === 0 ? 1 : 2 * Math.floor(Math.log2(certified)) + 2;
    }
    const near: ReturnType<typeof AutoMovieCoreSchedule.prepareAdvanceGrid> =
      AutoMovieCoreSchedule.prepareAdvanceGrid(128, travel);
    const far: ReturnType<typeof AutoMovieCoreSchedule.prepareAdvanceGrid> =
      AutoMovieCoreSchedule.prepareAdvanceGrid(1_000_000, travel);
    for (const margin of [37, 0.5, 5, 1.5, 1, 20, 5])
      for (const at of [0, 7, 0]) {
        const answers: number[] = [];
        const counts: number[] = [];
        for (const [advance, end] of [[near, 128], [far, 1_000_000], [near, 128]] as const) {
          calls = 0;
          const got: ReturnType<typeof advance> = advance(at, margin);
          assert.ok(got.success);
          assert.equal(got.value, scan(at, end, margin), `margin ${margin} from ${at}`);
          answers.push(got.value);
          counts.push(calls);
        }
        const certified: number = answers[0]! - at - 1;
        assert.ok(counts[0]! <= bound(certified), `${counts[0]} bounds for ${certified}`);
        assert.deepEqual(counts, [counts[0], counts[0], counts[0]], "unread instants cost nothing");
      }
    for (const [advance, end] of [[near, 128], [far, 1_000_000]] as const) {
      calls = 0;
      assert.deepEqual(advance(0, Infinity), { success: true, value: end + 1 });
      assert.ok(calls <= Math.ceil(Math.log2(end)) + 1, `${calls} bounds to the end ${end}`);
    }
    calls = 0;
    assert.deepEqual(far(5, 0), { success: true, value: 6 });
    assert.deepEqual(far(1_000_000, 5), { success: true, value: 1_000_001 });
    assert.equal(calls, 0, "no margin and the grid end need no bound");
  });

  /**
   * Each read keeps its own search: a bound that reads the same reader from
   * another instant mid-search leaves both answers equal to plain reads. With
   * travel(at, j) = j - at, margin 5 from 0 stops at 5 and margin 2.5 from 7
   * stops at 10.
   */
  test("answers a read made from inside another read's bound", (): void => {
    let depth: number = 0;
    let advance: ReturnType<typeof AutoMovieCoreSchedule.prepareAdvanceGrid> | undefined;
    const inner: ReturnType<ReturnType<typeof AutoMovieCoreSchedule.prepareAdvanceGrid>>[] = [];
    function travel(from: number, to: number): number {
      if (depth === 0) {
        ++depth;
        inner.push(advance!(7, 2.5));
        --depth;
      }
      return to - from;
    }
    advance = AutoMovieCoreSchedule.prepareAdvanceGrid(128, travel);
    for (const [at, margin, value] of [[0, 5, 5], [7, 2.5, 10], [0, 5, 5]] as const) {
      inner.length = 0;
      assert.deepEqual(advance(at, margin), { success: true, value }, `outer read from ${at}`);
      assert.ok(inner.length > 0, "the bound read the reader again");
      for (const got of inner)
        assert.deepEqual(got, { success: true, value: 10 }, "inner read from 7");
    }
  });
});

describe("AutoMovieCoreSchedule.checkLegality", (): void => {
  /**
   * `checkLegality` asks every rule about every entry and reports each non-null
   * answer with the rule id and the entry's index, entry by entry and rule by
   * rule in their declared order.
   *
   * Scenarios, three entries over 3 s:
   *
   * 1. A rule refusing turns and a rule refusing entries that end with the schedule
   *    both fire on the last entry, in rule order, after the turn's own finding
   *    on the middle entry.
   * 2. No rule, or rules that always answer null, report nothing.
   */
  test("checkLegality asks every rule about every entry and reports each non-null answer with the rule id and the entry's index, entry by entry and rule by rule in their declared order", (): void => {
    function entry(
      index: number,
      capability: string,
      start: number,
      end: number,
    ): IAutoMovieScheduleEntry {
      return {
        index,
        subject: "a",
        intent: { subject: "a", capability },
        start,
        end,
      };
    }
    const schedule: IAutoMovieSchedule = {
      entries: [
        entry(0, "reach", 0, 1),
        entry(1, "turn", 1, 2),
        entry(2, "turn", 2, 3),
      ],
      end: 3,
    };
    const rules: IAutoMovieCheckLegality.IRule[] = [
      {
        id: "no-turn",
        check: (e: IAutoMovieScheduleEntry): string | null =>
          e.intent.capability === "turn" ? "turned" : null,
      },
      {
        id: "no-last",
        check: (
          e: IAutoMovieScheduleEntry,
          whole: IAutoMovieSchedule,
        ): string | null =>
          e.end === whole.end
            ? `ends at ${e.end} of ${whole.end}`
            : null,
      },
    ];
    assert.deepEqual(AutoMovieCoreSchedule.checkLegality(schedule, rules), [
        { rule: "no-turn", entry: 1, detail: "turned" },
        { rule: "no-turn", entry: 2, detail: "turned" },
        { rule: "no-last", entry: 2, detail: "ends at 3 of 3" },
      ], "every finding, entry by entry and rule by rule");
    assert.deepEqual([
        AutoMovieCoreSchedule.checkLegality(schedule, []),
        AutoMovieCoreSchedule.checkLegality(schedule, [
          { id: "silent", check: (): string | null => null },
        ]),
      ], [[], []], "no rule, or a silent rule, reports nothing");
  });
});

describe("AutoMovieCoreSchedule.prepareEvaluate", (): void => {
  /**
   * `evaluateSchedule` reads one instant: the entries running at it, each with
   * its local time and phase over the half-open span [start, end), and each
   * subject's state from its latest ended entry, where of two ending together the
   * later-indexed one wins.
   *
   * Schedule: `a` reaches 0–1 then turns 1–1.5 and nods 1.25–1.5; `b` dodges
   * 0.5–0.75 then walks 0.75–1 without a state.
   *
   * Scenarios:
   *
   * 1. At 1 s the reach has just ended (its end is exclusive) and the turn has just
   *    begun at local 0, phase 0; `a` reads the reach's state and `b` the
   *    dodge's, since the stateless walk leaves it.
   * 2. At 1.25 s the turn is halfway (local 0.25, phase 0.5) and the nod starts.
   * 3. At 2 s nothing runs, and `a` reads the nod, which ends with the turn but is
   *    indexed after it.
   */
  test("evaluateSchedule reads one instant: the entries running at it, each with its local time and phase over the half-open span [start, end), and each subject's state from its latest ended entry, where of two ending together the later-indexed one wins", (): void => {
    function entry(
      index: number,
      subject: string,
      capability: string,
      start: number,
      end: number,
      state?: string,
    ): IAutoMovieScheduleEntry {
      return {
        index,
        subject,
        intent: { subject, capability },
        start,
        end,
        ...(state === undefined ? {} : { state }),
      };
    }
    const reach: IAutoMovieScheduleEntry = entry(0, "a", "reach", 0, 1, "reach");
    const dodge: IAutoMovieScheduleEntry = entry(
      1,
      "b",
      "dodge",
      0.5,
      0.75,
      "dodge",
    );
    const walk: IAutoMovieScheduleEntry = entry(2, "b", "walk", 0.75, 1);
    const turn: IAutoMovieScheduleEntry = entry(3, "a", "turn", 1, 1.5, "turn");
    const nod: IAutoMovieScheduleEntry = entry(4, "a", "nod", 1.25, 1.5, "nod");
    const schedule: IAutoMovieSchedule = {
      entries: [reach, dodge, walk, turn, nod],
      end: 1.5,
    };
    const evaluate = AutoMovieCoreSchedule.prepareEvaluate(schedule);
    function expected(
      seconds: number,
      active: IAutoMovieEvaluateSchedule.IActive[],
      states: Record<string, unknown>,
    ): IAutoMovieEvaluateSchedule.IInstant {
      return { time: seconds, active, states };
    }

    assert.deepEqual(evaluate(1), expected(1, [{ entry: turn, local: 0, ratio: 0 }], {
        a: "reach",
        b: "dodge",
      }), "at an end the next entry begins");
    assert.deepEqual(evaluate(1.25), expected(
        1.25,
        [
          { entry: turn, local: 0.25, ratio: 0.5 },
          { entry: nod, local: 0, ratio: 0 },
        ],
        { a: "reach", b: "dodge" },
      ), "halfway through the turn the nod starts");
    assert.deepEqual(evaluate(2), expected(2, [], { a: "nod", b: "dodge" }), "after everything the later index wins a shared end");
  });

  /**
   * Preparation places every entry's subject once. Samples read the entry
   * spans but never the schedule's entry list or a subject name again, in any
   * order. Renaming a subject needs a new preparation and moves its state.
   */
  test("places subjects once and samples in any order without reading them again", (): void => {
    let subjects: number = 0;
    let lists: number = 0;
    function entry(
      index: number,
      subject: string,
      start: number,
      end: number,
      state?: string,
    ): IAutoMovieScheduleEntry {
      return {
        index,
        get subject(): string {
          ++subjects;
          return subject;
        },
        intent: { subject, capability: "act" },
        start,
        end,
        ...(state === undefined ? {} : { state }),
      };
    }
    function schedule(nodder: string): IAutoMovieSchedule {
      const entries: IAutoMovieScheduleEntry[] = [
        entry(0, "a", 0, 1, "reach"),
        entry(1, "b", 0.5, 0.75, "dodge"),
        entry(2, "b", 0.75, 1),
        entry(3, "a", 1, 1.5, "turn"),
        entry(4, nodder, 1.25, 1.5, "nod"),
      ];
      return {
        get entries(): IAutoMovieScheduleEntry[] {
          ++lists;
          return entries;
        },
        end: 1.5,
      };
    }
    function read(
      instant: IAutoMovieEvaluateSchedule.IInstant,
    ): [number[][], Record<string, unknown>] {
      return [
        instant.active.map(
          ({ entry: { index }, local, ratio }: IAutoMovieEvaluateSchedule.IActive): number[] =>
            [index, local, ratio],
        ),
        instant.states,
      ];
    }
    const evaluate: ReturnType<typeof AutoMovieCoreSchedule.prepareEvaluate> =
      AutoMovieCoreSchedule.prepareEvaluate(schedule("a"));
    assert.equal(lists, 1);
    assert.equal(subjects, 5, "each entry's subject is placed once");
    subjects = 0;
    lists = 0;
    const answers: Record<number, [number[][], Record<string, unknown>]> = {
      0: [[[0, 0, 0]], {}],
      1: [[[3, 0, 0]], { a: "reach", b: "dodge" }],
      1.25: [[[3, 0.25, 0.5], [4, 0, 0]], { a: "reach", b: "dodge" }],
      2: [[], { a: "nod", b: "dodge" }],
    };
    for (const t of [2, 1, 1.25, 0, 1.25, 2, 1, 0])
      assert.deepEqual(read(evaluate(t)), answers[t], `at ${t} s`);
    assert.equal(subjects, 0, "samples reuse the placed subjects");
    assert.equal(lists, 0, "samples reuse the captured entries");
    assert.deepEqual(
      read(AutoMovieCoreSchedule.prepareEvaluate(schedule("c"))(2)),
      [[], { a: "turn", b: "dodge", c: "nod" }],
    );
  });

  /**
   * Preparation reads each entry's subject, start and end once. A sample reads
   * no span again, checks the state of each entry already ended and may read a
   * published state once more. The answer is the same however the entries are
   * supplied and whatever order the times are read in.
   *
   * Schedule, by start: a [0, 10] long, b [1, 2], a [2, 3], c [3, 4], b [3, 5],
   * b [4, 5], c [6, 7], a [8, 9]. The long entry stays active over every
   * later start. Both b entries ending at 5 tie, so the later index wins. An
   * entry whose end precedes its start ends without ever running, so the
   * reader cannot stop at a future start before it.
   */
  test("captures spans once and evaluates long overlaps, ties and every order", (): void => {
    let subjects: number = 0;
    let spans: number = 0;
    let states: number = 0;
    function entry(
      index: number,
      subject: string,
      start: number,
      end: number,
      state: string,
    ): IAutoMovieScheduleEntry {
      return {
        index,
        get subject(): string {
          ++subjects;
          return subject;
        },
        intent: { subject, capability: "act" },
        get start(): number {
          ++spans;
          return start;
        },
        get end(): number {
          ++spans;
          return end;
        },
        get state(): string {
          ++states;
          return state;
        },
      };
    }
    const authored: [string, number, number, string][] = [
      ["a", 0, 10, "long"],
      ["b", 1, 2, "b1"],
      ["a", 2, 3, "a2"],
      ["c", 3, 4, "c3"],
      ["b", 3, 5, "b4"],
      ["b", 4, 5, "b5"],
      ["c", 6, 7, "c6"],
      ["a", 8, 9, "a8"],
    ];
    const ends: number[] = authored.map(([, , end]): number => end);
    // Each time with its active [index, local, ratio] triples and states.
    const answers: [number, number[][], Record<string, string>][] = [
      [0.5, [[0, 0.5, 0.5 / 10]], {}],
      [2.5, [[0, 2.5, 2.5 / 10], [2, 0.5, 0.5]], { b: "b1" }],
      [4.5, [[0, 4.5, 4.5 / 10], [4, 1.5, 0.75], [5, 0.5, 0.5]], { a: "a2", b: "b1", c: "c3" }],
      [5, [[0, 5, 5 / 10]], { a: "a2", b: "b5", c: "c3" }],
      [7, [[0, 7, 7 / 10]], { a: "a2", b: "b5", c: "c6" }],
      [9.5, [[0, 9.5, 9.5 / 10]], { a: "a8", b: "b5", c: "c6" }],
    ];
    for (const reversed of [false, true]) {
      const indices: number[] = authored.map((_, index: number): number => index);
      if (reversed) indices.reverse();
      subjects = 0;
      spans = 0;
      const evaluate: ReturnType<typeof AutoMovieCoreSchedule.prepareEvaluate> =
        AutoMovieCoreSchedule.prepareEvaluate({
          entries: indices.map((index: number): IAutoMovieScheduleEntry => {
            const [subject, start, end, state] = authored[index]!;
            return entry(index, subject, start, end, state);
          }),
          end: 10,
        });
      assert.equal(subjects, authored.length, "one subject read per entry");
      assert.equal(spans, 2 * authored.length, "one start and one end read per entry");
      subjects = 0;
      spans = 0;
      for (const [t, active, expected] of [...answers].reverse().concat(answers)) {
        states = 0;
        const instant: IAutoMovieEvaluateSchedule.IInstant = evaluate(t);
        const order: number[][] = reversed ? [...active].reverse() : active;
        assert.deepEqual(
          instant.active.map(
            ({ entry: { index }, local, ratio }: IAutoMovieEvaluateSchedule.IActive): number[] =>
              [index, local, ratio],
          ),
          order,
          `${reversed ? "reversed" : "ordered"} active at ${t} s`,
        );
        assert.deepEqual(instant.states, expected, `${reversed ? "reversed" : "ordered"} states at ${t} s`);
        // Every ended entry's state is checked; a published state may be read
        // once more for its value.
        const ended: number = ends.filter((end: number): boolean => end <= t).length;
        const published: number = Object.keys(expected).length;
        assert.ok(
          ended <= states && states <= ended + published,
          `${states} state reads for ${ended} ended entries at ${t} s`,
        );
      }
      assert.equal(subjects, 0, "samples read no subject");
      assert.equal(spans, 0, "samples read no span");
    }

    const backward: ReturnType<typeof AutoMovieCoreSchedule.prepareEvaluate> =
      AutoMovieCoreSchedule.prepareEvaluate({
        entries: [
          entry(0, "a", 0, 1, "a0"),
          entry(1, "b", 5, 1, "b-back"),
          entry(2, "a", 6, 7, "a6"),
        ],
        end: 7,
      });
    assert.deepEqual(backward(2), { time: 2, active: [], states: { a: "a0", b: "b-back" } });
  });

  /**
   * Each sample keeps its own working lists: a state getter that samples the
   * same reader at 0.5 s mid-sample leaves both answers equal to plain reads.
   *
   * Schedule: a [0, 1] a0, b [0, 2] b0, a [1, 3] a1, c [2, 4] c2.
   *
   * - At 3.5 s c2 runs at local 1.5, phase 0.75; a reads a1 and b reads b0.
   * - At 1.5 s b0 runs at local 1.5, phase 0.75, and a1 at local 0.5, phase
   *   0.25; a reads a0.
   * - At 0.5 s a0 runs at local 0.5, phase 0.5, and b0 at local 0.5, phase
   *   0.25; nothing has ended, so no state is read.
   */
  test("answers a sample read from inside another sample of the same reader", (): void => {
    let depth: number = 0;
    let evaluate: ReturnType<typeof AutoMovieCoreSchedule.prepareEvaluate> | undefined;
    const inner: [number[][], Record<string, unknown>][] = [];
    function read(
      instant: IAutoMovieEvaluateSchedule.IInstant,
    ): [number[][], Record<string, unknown>] {
      return [
        instant.active.map(
          ({ entry: { index }, local, ratio }: IAutoMovieEvaluateSchedule.IActive): number[] =>
            [index, local, ratio],
        ),
        instant.states,
      ];
    }
    function entry(
      index: number,
      subject: string,
      start: number,
      end: number,
      state: string,
    ): IAutoMovieScheduleEntry {
      return {
        index,
        subject,
        intent: { subject, capability: "act" },
        start,
        end,
        get state(): string {
          if (depth === 0) {
            ++depth;
            inner.push(read(evaluate!(0.5)));
            --depth;
          }
          return state;
        },
      };
    }
    evaluate = AutoMovieCoreSchedule.prepareEvaluate({
      entries: [
        entry(0, "a", 0, 1, "a0"),
        entry(1, "b", 0, 2, "b0"),
        entry(2, "a", 1, 3, "a1"),
        entry(3, "c", 2, 4, "c2"),
      ],
      end: 4,
    });
    const nested: [number[][], Record<string, unknown>] = [
      [[0, 0.5, 0.5], [1, 0.5, 0.25]],
      {},
    ];
    for (const [t, expected] of [
      [3.5, [[[3, 1.5, 0.75]], { a: "a1", b: "b0" }]],
      [1.5, [[[1, 1.5, 0.75], [2, 0.5, 0.25]], { a: "a0" }]],
      [3.5, [[[3, 1.5, 0.75]], { a: "a1", b: "b0" }]],
    ] as const) {
      inner.length = 0;
      assert.deepEqual(read(evaluate(t)), expected, `outer sample at ${t} s`);
      assert.ok(inner.length > 0, "a state getter sampled the reader again");
      for (const got of inner) assert.deepEqual(got, nested, "inner sample at 0.5 s");
    }
  });
});

describe("AutoMovieCoreSchedule.measure", (): void => {
  /**
   * `measureSchedule` reads pacing from a schedule: actions per minute, the share
   * of actions that follow the same subject's previous action within the
   * combination gap, each subject's lateral displacement share and idle time over
   * its presence, the share of the runtime with the camera moving (overlaps
   * counted once) and cuts per minute.
   *
   * Schedule, 30 s:
   *
   * - `a` acts at 0–1, 1.25–2 and 5–6;
   * - `b` dodges 0–2 (lateral 0.25, linear 0.25) and walks 2–4 (linear 0.5),
   *   present only over 0–10;
   * - `c` watches 0–30, classified idle;
   * - The camera moves 10–20 and 15–25 and cuts twice, at 20 and at 25.
   *
   * Scenarios:
   *
   * 1. Three actions over half a minute are 6 per minute. Only the second follows
   *    its predecessor within the default 0.5 s gap (0.25 s), a share of 1/3.
   * 2. `a` is busy 1 + 0.75 + 1 = 2.75 s of 30, idle 27.25 s, with no displacement;
   *    `b` moves 0.25 of 1 m laterally, a share of 0.25, and is busy 4 of its 10
   *    present seconds; `c` is idle all 30 s; the camera is busy over the union
   *    10–25, idle 15 s, its zero-length cuts adding nothing.
   * 3. The moving union 10–25 is half the runtime; two cuts are 4 per minute.
   * 4. An empty schedule of no duration measures zero throughout.
   */
  test("measureSchedule reads pacing from a schedule: actions per minute, the share of actions that follow the same subject's previous action within the combination gap, each subject's lateral displacement share and idle time over its presence, the share of the runtime with the camera moving (overlaps counted once) and cuts per minute", (): void => {
    let index: number = 0;
    function entry(
      subject: string,
      capability: string,
      start: number,
      end: number,
    ): IAutoMovieScheduleEntry {
      return {
        index: index++,
        subject,
        intent: { subject, capability },
        start,
        end,
      };
    }
    const schedule: IAutoMovieSchedule = {
      entries: [
        entry("a", "kick", 0, 1),
        entry("a", "kick", 1.25, 2),
        entry("a", "kick", 5, 6),
        entry("b", "dodge", 0, 2),
        entry("b", "walk", 2, 4),
        entry("c", "watch", 0, 30),
        entry("camera", "move", 10, 20),
        entry("camera", "move", 15, 25),
        entry("camera", "cut", 20, 20),
        entry("camera", "cut", 25, 25),
      ],
      end: 30,
    };
    const classify: IAutoMovieMeasureSchedule.IClassify = {
      action: (e: IAutoMovieScheduleEntry): boolean =>
        e.intent.capability === "kick",
      displacement: (
        e: IAutoMovieScheduleEntry,
      ): IAutoMovieMeasureSchedule.IDisplacement =>
        e.intent.capability === "dodge"
          ? { lateral: 0.25, linear: 0.25 }
          : e.intent.capability === "walk"
            ? { lateral: 0, linear: 0.5 }
            : { lateral: 0, linear: 0 },
      idle: (e: IAutoMovieScheduleEntry): boolean =>
        e.intent.capability === "watch",
      presence: (subject: string): IAutoMovieMeasureSchedule.IPresence =>
        subject === "b" ? { start: 0, end: 10 } : { start: 0, end: 30 },
      cameraMoves: (e: IAutoMovieScheduleEntry): boolean =>
        e.intent.capability === "move",
      cut: (e: IAutoMovieScheduleEntry): boolean => e.intent.capability === "cut",
    };
    const expected: IAutoMovieMeasureSchedule.IMeasure = {
      actionsPerMinute: 6,
      combinationShare: 1 / 3,
      subjects: {
        a: { lateralShare: 0, idleDuration: 27.25 },
        b: { lateralShare: 0.25, idleDuration: 6 },
        c: { lateralShare: 0, idleDuration: 30 },
        camera: { lateralShare: 0, idleDuration: 15 },
      },
      cameraMotionShare: 0.5,
      cutsPerMinute: 4,
    };
    assert.deepEqual(AutoMovieCoreSchedule.measure(schedule, classify), expected, "the pacing of the schedule");
    assert.deepEqual(AutoMovieCoreSchedule.measure({ entries: [], end: 0 }, classify), {
        actionsPerMinute: 0,
        combinationShare: 0,
        subjects: {},
        cameraMotionShare: 0,
        cutsPerMinute: 0,
      }, "an empty schedule measures zero");
  });
});

describe("AutoMovieCoreSchedule.measure work", (): void => {
  /**
   * `measure` reads each entry's subject once, whatever the numbers of
   * entries, actions and subjects. The classification keeps its order: every
   * entry's action call, then per subject in first-seen order its entries'
   * displacements, its presence and its entries' idle calls, then every
   * entry's camera move, then every entry's cut.
   *
   * Fixture: S subjects, each with K entries interleaved by k. Entry k of a
   * subject runs [1.25 k, 1.25 k + 1], so consecutive entries of a subject are
   * 0.25 s apart and the schedule ends at E = 1.25 (K - 1) + 1. All but the
   * last entry of each subject are actions; entry 0 is idle and cut; subject
   * 0's entries move the camera; every displacement is 1 lateral, 3 linear.
   *
   * Expected: actions A = S (K - 1); with gap 0.5 every action but each
   * subject's first combines, S (K - 2) of A, and with gap 0.2 none does.
   * Lateral share 1/4; idle E - (K - 1), the busy entries 1..K-1 being
   * disjoint unit spans; camera share K / E; cuts S per E / 60 minutes.
   */
  test("reads each subject once and keeps the classification order", (): void => {
    for (const [subjects, keys] of [[2, 3], [3, 8], [5, 13]] as const)
      for (const gap of [0.5, 0.2]) {
        let reads: number = 0;
        const places: Map<IAutoMovieScheduleEntry, [number, number]> = new Map();
        const names: string[] = Array.from(
          { length: subjects },
          (_: unknown, s: number): string => `subject-${subjects - s}`,
        );
        const entries: IAutoMovieScheduleEntry[] = [];
        for (let k: number = 0; k < keys; ++k)
          for (let s: number = 0; s < subjects; ++s) {
            const name: string = names[s]!;
            const entry: IAutoMovieScheduleEntry = {
              index: entries.length,
              get subject(): string {
                ++reads;
                return name;
              },
              intent: { subject: name, capability: "act" },
              start: 1.25 * k,
              end: 1.25 * k + 1,
            };
            places.set(entry, [s, k]);
            entries.push(entry);
          }
        const end: number = 1.25 * (keys - 1) + 1;
        const calls: string[] = [];
        function place(entry: IAutoMovieScheduleEntry): [number, number] {
          return places.get(entry)!;
        }
        const measured: IAutoMovieMeasureSchedule.IMeasure =
          AutoMovieCoreSchedule.measure(
            { entries, end },
            {
              combinationGap: gap,
              action(entry: IAutoMovieScheduleEntry): boolean {
                calls.push(`action ${entry.index}`);
                return place(entry)[1] < keys - 1;
              },
              displacement(entry: IAutoMovieScheduleEntry): IAutoMovieMeasureSchedule.IDisplacement {
                calls.push(`displacement ${entry.index}`);
                return { lateral: -1, linear: 3 };
              },
              presence(subject: string): IAutoMovieMeasureSchedule.IPresence {
                calls.push(`presence ${subject}`);
                return { start: 0, end };
              },
              idle(entry: IAutoMovieScheduleEntry): boolean {
                calls.push(`idle ${entry.index}`);
                return place(entry)[1] === 0;
              },
              cameraMoves(entry: IAutoMovieScheduleEntry): boolean {
                calls.push(`camera ${entry.index}`);
                return place(entry)[0] === 0;
              },
              cut(entry: IAutoMovieScheduleEntry): boolean {
                calls.push(`cut ${entry.index}`);
                return place(entry)[1] === 0;
              },
            },
          );
        const label: string = `${subjects} subjects, ${keys} keys, gap ${gap}`;
        assert.equal(reads, entries.length, `${label}: subject reads`);

        const order: number[] = entries.map(({ index }: IAutoMovieScheduleEntry): number => index);
        function own(s: number): number[] {
          return order.filter((index: number): boolean => index % subjects === s);
        }
        assert.deepEqual(calls, [
          ...order.map((index: number): string => `action ${index}`),
          ...names.flatMap((name: string, s: number): string[] => [
            ...own(s).map((index: number): string => `displacement ${index}`),
            `presence ${name}`,
            ...own(s).map((index: number): string => `idle ${index}`),
          ]),
          ...order.map((index: number): string => `camera ${index}`),
          ...order.map((index: number): string => `cut ${index}`),
        ], `${label}: classification order`);

        const actions: number = subjects * (keys - 1);
        const combined: number = gap === 0.5 ? subjects * (keys - 2) : 0;
        const minutes: number = end / 60;
        assert.ok(nclose(measured.actionsPerMinute, actions / minutes, 1e-12), `${label}: actions per minute`);
        assert.ok(nclose(measured.combinationShare, combined / actions, 1e-12), `${label}: combination share`);
        assert.ok(nclose(measured.cameraMotionShare, keys / end, 1e-12), `${label}: camera share`);
        assert.ok(nclose(measured.cutsPerMinute, subjects / minutes, 1e-12), `${label}: cuts per minute`);
        assert.deepEqual(Object.keys(measured.subjects), names, `${label}: first-seen subjects`);
        for (const name of names) {
          const subject: IAutoMovieMeasureSchedule.ISubject = measured.subjects[name]!;
          assert.ok(nclose(subject.lateralShare, 0.25, 1e-12), `${label}: ${name} lateral share`);
          assert.ok(nclose(subject.idleDuration, end - (keys - 1), 1e-12), `${label}: ${name} idle`);
        }
      }
  });
});

describe("AutoMovieCoreSchedule played cues", (): void => {
  test("caller-managed walks observe edits and cue refusals retain declaration order", (): void => {
    const track: IAutoMovieScheduleCue[] = [];
    track[0] = { name: "z", time: 0 };
    track[2] = { name: "a", time: 0.25 };
    track[3] = { name: "z", time: 0.5 };
    const laws: IAutoMovieScheduleLaws = {
      timing: (): ReturnType<IAutoMovieScheduleLaws["timing"]> =>
        ({ success: true, value: { duration: 1 } }),
      cues: { track },
    };
    const walk: ReturnType<typeof createScheduleWalk> & {
      placedByAnchor: Map<string, IAutoMovieScheduleEntry>;
    } = {
      ...createScheduleWalk(laws),
      placedByAnchor: new Map(),
    };
    const intent: IAutoMovieIntent = { subject: "reader", capability: "read", anchor: "old" };
    const entry: IAutoMovieScheduleEntry = {
      subject: intent.subject, index: 0, start: 0, end: 1, intent,
    };
    walk.anchored.push(entry);
    assert.equal(findScheduleAnchor(walk, "old"), entry);
    intent.anchor = "new";
    assert.equal(findScheduleAnchor(walk, "old"), undefined);
    assert.equal(findScheduleAnchor(walk, "new"), entry);
    walk.anchored.pop();
    assert.equal(findScheduleAnchor(walk, "new"), undefined);
    const aligned: AutoMovieCoreSchedule.PlacementResult =
      AutoMovieCoreSchedule.resolveResult(
        AutoMovieCoreComposition.at("track", intent, 0, { event: "z", index: 1 }),
        laws,
      );
    assert.ok(aligned.success);
    assert.equal(aligned.value.entries[0]?.start, 0.5);
    function alternatives(event: string): readonly string[] {
      const result: AutoMovieCoreSchedule.PlacementResult =
        AutoMovieCoreSchedule.resolveResult(
          AutoMovieCoreComposition.at("track", intent, 0, { event, index: 2 }),
          laws,
        );
      assert.ok(!result.success);
      const error: AutoMovieCoreSchedule.PlacementError = result.errors[0]!;
      assert.ok(error.domain === "schedule" && (error.kind === "event" || error.kind === "index"));
      return error.alternatives;
    }
    assert.deepEqual(alternatives("absent"), ["z", "a"]);
    assert.deepEqual(alternatives("z"), ["0", "1"]);
  });

  test("nested readers reuse admitted anchors and stop at the requested occurrence", (): void => {
    let reads: number = 0;
    let admittedReads: number = 0;
    let admitted: boolean = false;
    const source: IAutoMovieIntent = {
      subject: "carrier",
      capability: "move",
      get anchor(): string {
        if (admitted) ++admittedReads;
        return "route";
      },
    };
    const laws: IAutoMovieScheduleLaws = {
      timing(intent: IAutoMovieIntent): ReturnType<IAutoMovieScheduleLaws["timing"]> {
        if (intent !== source) admitted = true;
        return { success: true, value: { duration: 8 } };
      },
      cues: {
        signals: ["mark", "stop", "stop", "later"].map(
          (name: string, index: number): IAutoMovieScheduleCue => ({
            get name(): string {
              ++reads;
              return name;
            },
            time: index + 1,
          }),
        ),
      },
    };
    function reader(subject: string, index: number): IAutoMovieIntent {
      return {
        subject,
        capability: "follow",
        until: { type: "anchor-event", of: "signals", event: "stop", index },
      };
    }
    const placed: AutoMovieCoreSchedule.PlacementResult =
      AutoMovieCoreSchedule.resolveResult(
        AutoMovieCoreComposition.parallel(
          source,
          AutoMovieCoreComposition.parallel(reader("left", 0), reader("right", 1)),
          AutoMovieCoreComposition.at("route", { subject: "other", capability: "follow" }),
        ),
        laws,
      );
    assert.ok(placed.success);
    assert.deepEqual(placed.value.entries.map(
      (entry: IAutoMovieScheduleEntry): number => entry.end,
    ), [8, 2, 3, 8]);
    assert.equal(admittedReads, 0);
    assert.equal(reads, 2 + 3);
  });

  /**
   * Action anchors cue their played events on the film clock.
   *
   * Scenarios:
   *
   * 1. An uncut two-second action cues the responder at its second contact.
   * 2. A cut exactly at the first contact preserves that cue and planned timing.
   * 3. A cut before contact or selection of the abandoned second occurrence refuses.
   * 4. A distinct film-time cue track retains its authored cue.
   */
  test("action anchors cue their played events on the film clock", (): void => {
    const source: IAutoMovieIntent = {
      subject: "actor",
      capability: "sit",
      anchor: "seat",
    };
    const response: IAutoMovieIntent = {
      subject: "partner",
      capability: "respond",
    };
    function resolve(
      anchor: string,
      index: number,
      until?: IAutoMovieIntent["until"],
    ): AutoMovieCoreSchedule.PlacementResult {
      return AutoMovieCoreSchedule.resolveResult(
        AutoMovieCoreComposition.sequence(
          { ...source, ...(until === undefined ? {} : { until }) },
          AutoMovieCoreComposition.at(anchor, response, 0, {
            event: "contact",
            index,
          }),
        ),
        {
          timing: (intent: IAutoMovieIntent): ReturnType<IAutoMovieScheduleLaws["timing"]> =>
            ({
              success: true,
              value:
                intent.capability === "sit"
                  ? {
                      duration: 2,
                      events: [
                        { name: "contact", time: 0.5 },
                        { name: "contact", time: 1.5 },
                      ],
                    }
                  : { duration: 1 },
            }),
          cues: { "intended-seat": [{ name: "contact", time: 0.5 }] },
        },
      );
    }

    const full = resolve("seat", 1);
    assert.ok(full.success);
    assert.deepEqual(full.value.entries[1]!.start, 1.5, "second played contact");
    const exact = resolve("seat", 0, {
      type: "event",
      event: "contact",
    });
    assert.ok(exact.success);
    assert.deepEqual(exact.value.entries[1]!.start, 0.5, "contact at the exact cut");
    assert.deepEqual(exact.value.entries[0]!.events, [
        { name: "contact", time: 0.5 },
        { name: "contact", time: 1.5 },
      ], "stored timing stays planned");

    const absent = resolve("seat", 0, { type: "share", ratio: 0.125 });
    assert.ok(!absent.success, "cut abandons the planned contact");
    const error = absent.errors[0]!;
    assert.equal(Object.getPrototypeOf(error), Object.prototype);
    assert.ok(error.domain === "schedule" && error.kind === "event" &&
      error.of === "seat" &&
      !error.alternatives.includes("contact"));

    const later = resolve("seat", 1, { type: "event", event: "contact" });
    assert.ok(!later.success, "abandoned later occurrence has no index");
    const authored = resolve("intended-seat", 0, {
      type: "share",
      ratio: 0.125,
    });
    assert.ok(authored.success);
    assert.deepEqual(authored.value.entries[1]!.start, 0.5, "authored cue track is still usable");
  });
});

describe("AutoMovieCoreSchedule.resolveResult index events", (): void => {
  /**
   * A part aligned to an anchor by an occurrence index counts that occurrence of
   * an event, so an index with no event is refused rather than read as the
   * anchor's contact.
   *
   * Scenarios:
   *
   * 1. A part aligned to a 2 s kick anchored "k" with `index` 1 and no event
   *    returns a diagnostic of code `index` whose value is 1 and
   *    whose `of` is "k".
   * 2. The same part aligned with the event `impact` and `index` 0 starts at the
   *    kick's impact, 1.0 s.
   * 3. A timing law demands a sibling sequence. Its second action fails at
   *    film second 2, either aligning to occurrence 3 or reading the cue law.
   */
  test("A part aligned to an anchor by an occurrence index counts that occurrence of an event, so an index with no event is refused rather than read as the anchor's contact", (): void => {
    const laws: IAutoMovieScheduleLaws = {
      timing: (intent: IAutoMovieIntent): ReturnType<IAutoMovieScheduleLaws["timing"]> =>
        ({
          success: true,
          value:
            intent.capability === "kick"
              ? {
                  duration: 2,
                  contact: "impact",
                  events: [{ name: "impact", time: 1 }],
                }
              : { duration: 1 },
        }),
    };
    const kick: IAutoMovieIntent = {
      subject: "a",
      capability: "kick",
      anchor: "k",
    };
    const step: IAutoMovieIntent = { subject: "b", capability: "step" };

    // 1. An index with no event.
    const refused = AutoMovieCoreSchedule.resolveResult(
      AutoMovieCoreComposition.sequence(
        kick,
        AutoMovieCoreComposition.at("k", step, 0, { index: 1 }),
      ),
      laws,
    );
    assert.ok(!refused.success);
    const finding = refused.errors[0]!;
    assert.ok(finding.domain === "schedule" && finding.kind === "index" &&
        finding.value === 1 &&
        finding.of === "k", "an index with no event is refused on code index");

    // 2. The same alignment naming its event.
    const placed = AutoMovieCoreSchedule.resolveResult(
      AutoMovieCoreComposition.parallel(
        kick,
        AutoMovieCoreComposition.at("k", step, 0, {
          event: "impact",
          index: 0,
        }),
      ),
      laws,
    );
    assert.ok(placed.success);
    const start: number | undefined = placed.value.entries.find(
      (e: IAutoMovieScheduleEntry): boolean => e.intent.subject === "b",
    )?.start;
    assert.ok(start !== undefined && Math.abs(start - 1) < 1e-12, `aligned to the impact the step starts at 1.0 s (${start})`);

    const alignment = AutoMovieCoreComposition.at("track", step, 0, {
      event: "beat",
      index: 3,
    });
    const group = AutoMovieCoreComposition.parallel(
      { subject: "reader", capability: "read" },
      AutoMovieCoreComposition.sequence(kick, alignment),
    );
    const demanded: AutoMovieCoreSchedule.PlacementError[] = [];
    const dependent: IAutoMovieScheduleLaws = {
      timing(intent, context) {
        if (intent.subject === "reader") {
          const demand: ReturnType<NonNullable<typeof context.demand>> = context.demand!("a");
          if (!demand.success) demanded.push(...demand.errors);
        }
        return { success: true, value: { duration: 2 } };
      },
      instants: () => [{ name: "beat", time: 1 }],
    };
    const diagnosis = AutoMovieCoreSchedule.resolveResult(group, dependent);
    assert.ok(!diagnosis.success);
    assert.equal(diagnosis.value?.end, 2);
    assert.deepEqual(diagnosis.value?.entries.map(({ intent }) => intent), [kick]);
    const placement = diagnosis.errors[0]!;
    assert.deepEqual(demanded, [placement]);
    assert.ok(placement.domain === "schedule" && placement.kind === "index" &&
      placement.site.placement === alignment && placement.site.slot === 2 &&
      placement.site.start === 2 && placement.site.ordinal === 3, "demand retains the failing alignment");
    const payload = new Error("track unavailable");
    const callback = AutoMovieCoreSchedule.resolveResult(group, {
      ...dependent,
      instants: () => {
        throw payload;
      },
    });
    assert.ok(!callback.success);
    assert.deepEqual(callback.value, diagnosis.value);
    const failure = callback.errors[0]!;
    assert.ok(failure.domain === "schedule" && failure.kind === "callback" && failure.axis === "instants" &&
      failure.value === payload && failure.site.placement === alignment &&
      failure.site.slot === 2 && failure.site.start === 2 && failure.site.ordinal === 3, "demand retains the first callback refusal");
  });

  test("only playable attempts advance the clock and only admitted actions publish state", (): void => {
    const refusal: IAutoMovieMotionError = {
      domain: "motion", kind: "reach", severity: "error",
      performer: "actor", act: "touch", instance: 1,
      path: "target", axis: "target", value: 2, feasible: null,
      expected: "within reach", reason: "The hand stops short.", fix: "Bring the target closer.",
    };
    const missing: IAutoMovieMotionError = {
      ...refusal, kind: "participant", act: "meet", path: "partner", axis: "partner",
      value: "other", expected: "a placed partner", reason: "No partner is present.", fix: "Place the partner.",
    };
    const warning: IAutoMovieMotionError = {
      ...refusal, kind: "parameter", severity: "warning", path: "sway", axis: "sway",
      value: 0.4, expected: "a quiet stance", reason: "Wide sway.", fix: "Reduce the sway.",
    };
    const published: string[] = [];
    const result: AutoMovieCoreSchedule.PlacementResult = AutoMovieCoreSchedule.resolveResult(
      AutoMovieCoreComposition.sequence(
        { subject: "actor", capability: "touch", anchor: "attempt" },
        { subject: "actor", capability: "meet", anchor: "absent" },
        { subject: "actor", capability: "stand", anchor: "next" },
      ),
      {
        timing(intent: IAutoMovieIntent): ReturnType<IAutoMovieScheduleLaws["timing"]> {
          if (intent.capability === "touch") return {
            success: false, errors: [refusal], warnings: [warning],
            value: { duration: 2, contact: "tap", events: [{ name: "tap", time: 1 }] },
          };
          if (intent.capability === "meet")
            return { success: false, errors: [missing], value: null };
          return { success: true, value: { duration: 1 } };
        },
        state(entry: IAutoMovieScheduleEntry): void {
          published.push(entry.intent.capability);
        },
      },
    );
    assert.ok(!result.success && result.value !== null);
    assert.deepEqual(result.errors, [refusal, missing]);
    assert.deepEqual(result.warnings, [warning]);
    assert.deepEqual(published, ["stand"]);
    assert.deepEqual(result.value.entries.map(({ intent, start, end }) => [intent.anchor, start, end]), [
      ["next", 2, 3],
    ]);
    assert.equal(result.value.end, 3);
  });

  test("a reentrant duplicate anchor leaves only the admitted entry", (): void => {
    const first: IAutoMovieIntent = {
      subject: "first",
      capability: "place",
      anchor: "shared",
    };
    const second: IAutoMovieIntent = {
      subject: "second",
      capability: "place",
      anchor: "shared",
    };
    const result: AutoMovieCoreSchedule.PlacementResult =
      AutoMovieCoreSchedule.resolveResult(
        AutoMovieCoreComposition.parallel(first, second),
        {
          timing(intent, context): ReturnType<IAutoMovieScheduleLaws["timing"]> {
            if (intent.subject === first.subject) context.demand?.(second.subject);
            return { success: true, value: { duration: 1 } };
          },
        },
      );
    assert.ok(!result.success);
    assert.equal(result.errors[0]?.kind, "duplicate");
    assert.deepEqual(result.value?.entries.map(({ intent }) => intent), [second]);
  });
});

test("pending prefixes keep their place through a cycle and read names once", (): void => {
  const events: unknown[] = [];
  let scans: number = 0;
  let reference: string = "trigger";
  const group: ReturnType<typeof AutoMovieCoreComposition.parallel> = AutoMovieCoreComposition.parallel(
    AutoMovieCoreComposition.sequence(
      { subject: "a", capability: "open" },
      { subject: "a", anchor: "trigger", capability: "ask" },
    ),
    AutoMovieCoreComposition.sequence(
      { subject: "b", capability: "before" },
      { subject: "b", capability: "middle" },
      AutoMovieCoreComposition.sequence({
        subject: "b",
        capability: "answer",
        parameters: {
          get names(): string[] {
            ++scans;
            return [reference];
          },
        },
      }),
    ),
    { subject: "b", capability: "later", anchor: "last" },
  );
  const laws: IAutoMovieScheduleLaws = {
    timing(
      intent: IAutoMovieIntent,
      context: Parameters<IAutoMovieScheduleLaws["timing"]>[1],
    ): ReturnType<IAutoMovieScheduleLaws["timing"]> {
      events.push(intent.capability);
      if (intent.capability === "ask") {
        events.push(context.meeting!("a"));
        events.push(context.demand!("b", 2).value);
        events.push(context.horizon!("b"));
        events.push(context.demand!("b").value);
        events.push(context.demandAnchor!("last").value, context.meeting!("b"));
      }
      if (intent.capability === "before")
        events.push(context.demand!("a").value, context.horizon!("b"));
      // This part is placing at 1. The later pending sibling still starts at 0.
      if (intent.capability === "middle") events.push(context.horizon!("b"));
      return { success: true, value: { duration: 1 } };
    },
  };
  assert.ok(AutoMovieCoreSchedule.resolveResult(group, laws).success);
  assert.equal(scans, 1);
  assert.deepEqual(events, [
    "open", "ask", undefined, "before", "cycle", 0, "middle", 0, "placed", 2, "cycle",
    "later", "placed", 0, "answer",
  ]);

  // Recompiling the same tree must observe the changed parameter.
  events.length = 0;
  reference = "other";
  assert.ok(AutoMovieCoreSchedule.resolveResult(group, laws).success);
  assert.equal(scans, 2);
  assert.deepEqual(events, [
    "open", "ask", undefined, "before", "cycle", 0, "middle", 0, "placed", 2,
    "answer", "placed", "later", "placed", 0,
  ]);
});

describe("AutoMovieCoreSchedule realized anchors", (): void => {
  /**
   * An anchor exposes its realized cues while retaining the placed plan.
   *
   * Scenarios:
   *
   * 1. A cutoff at 1.25 s keeps its exact mark and discards later marks.
   * 2. A bare alignment falls back to the action start when its contact is lost.
   *    Naming the end takes the cutoff, and an anchored cut can use its mark.
   * 3. A law failure keeps its payload and the requesting placement's location.
   */
  test("an anchor exposes its realized cues while retaining the placed plan", (): void => {
    const lead: IAutoMovieIntent = {
      subject: "lead",
      capability: "lead",
      anchor: "carrier",
    };
    const follower: IAutoMovieIntent = {
      subject: "follower",
      capability: "wait",
    };
    const last: IAutoMovieIntent = {
      subject: "last",
      capability: "wait",
      until: { type: "anchor-event", of: "carrier", event: "mark" },
    };
    const laws: IAutoMovieScheduleLaws = {
      timing: (intent: IAutoMovieIntent): ReturnType<IAutoMovieScheduleLaws["timing"]> =>
        ({
          success: true,
          value:
            intent === lead
              ? {
                  duration: 4,
                  contact: "contact",
                  events: [
                    { name: "mark", time: 1.25 },
                    { name: "contact", time: 2 },
                    { name: "mark", time: 3 },
                  ],
                }
              : { duration: 2 },
        }),
      realizedEnd: (entry) => (entry.intent === lead ? 1.25 : undefined),
    };
    const placed = AutoMovieCoreSchedule.resolveResult(
      AutoMovieCoreComposition.parallel(
        lead,
        AutoMovieCoreComposition.at("carrier", follower, 0),
        AutoMovieCoreComposition.at(
          "carrier",
          { ...follower, subject: "closing" },
          0,
          { event: "end" },
        ),
        last,
      ),
      laws,
    );
    assert.ok(placed.success);
    const schedule = placed.value;
    assert.equal(
      schedule.entries.find((entry) => entry.intent === follower)?.start,
      0,
    );
    assert.equal(
      schedule.entries.find((entry) => entry.subject === "closing")?.start,
      1.25,
    );
    assert.equal(
      schedule.entries.find((entry) => entry.intent === last)?.end,
      1.25,
    );
    const original = schedule.entries.find((entry) => entry.intent === lead);
    assert.ok(original);
    assert.equal(original.end, 4);
    assert.equal(original.contact, 2);
    assert.equal(original.events?.[2]?.time, 3);

    const alignment = AutoMovieCoreComposition.at("carrier", follower, 0, {
      event: "mark",
      index: 1,
    });
    const composition = AutoMovieCoreComposition.parallel(lead, alignment);
    const missing = AutoMovieCoreSchedule.resolveResult(composition, laws);
    assert.ok(!missing.success);
    assert.equal(missing.value?.end, 4);
    assert.deepEqual(missing.value?.entries.map(({ intent }) => intent), [lead]);
    const placement = missing.errors[0]!;
    assert.ok(placement.domain === "schedule" && placement.kind === "index");
    assert.equal(placement.site.ordinal, 1);
    assert.equal(placement.site.placement, alignment);

    const payload = new Error("The production could not read its closing second");
    const throwing: IAutoMovieScheduleLaws = {
      ...laws,
      realizedEnd: (): never => {
        throw payload;
      },
    };
    const failed = AutoMovieCoreSchedule.resolveResult(composition, throwing);
    assert.ok(!failed.success);
    const callback = failed.errors[0]!;
    assert.ok(callback.domain === "schedule" && callback.kind === "callback");
    assert.equal(callback.axis, "realizedEnd");
    assert.equal(callback.value, payload);
    assert.equal(callback.site.placement, alignment);
    assert.equal(callback.site.slot, 1);
    assert.equal(callback.site.start, 0);
    assert.equal(callback.site.ordinal, 1);
  });
});
