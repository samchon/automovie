import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { bindPasses } from "../internal/test/bindPasses";
import { clockSeconds } from "../internal/test/clockSeconds";
import { readStaged } from "../internal/test/readStaged";
import { missStaged } from "../internal/test/missStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { stateBodies } from "../internal/test/stateBodies";
import { TRIAL_SETTING } from "../internal/test/trial/TRIAL_SETTING";
import { atMoment } from "../internal/test/trial/atMoment";
import { createBlockRig } from "../internal/test/trial/createBlockRig";
import { createHorseWalk } from "../internal/test/trial/createHorseWalk";
import { createPersonWalk } from "../internal/test/trial/createPersonWalk";
import { momentAt } from "../internal/test/trial/momentAt";
import { placeBody } from "../internal/test/trial/placeBody";
import { spanOf } from "../internal/test/trial/spanOf";
import { withTimed } from "../internal/test/trial/withTimed";
import { AutoMovieKinematicsPhaseCut } from "./AutoMovieKinematicsPhaseCut";
import { AutoMovieKinematicsStagingPlaying } from "./AutoMovieKinematicsStagingPlaying";

type IAnswer = ReturnType<typeof AutoMovieKinematicsPhaseCut.cut>;

for (const variant of ["base", "bare"] as const) {
  for (const [height, mass, period] of [[1.75, 70, 1.044], [1.55, 52, 0.982]] as const)
    test(`equal heel intervals and double support at ${height} m with ${variant}`, () => {
      withTimed(createPersonWalk(height, mass, variant), ({ staging, schedule: { seconds, missed } }) => {
        const { phases } = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds, missed }));
        const heels: number[] = [];
        let both = 0;
        let previous = new Set<number>();
        for (const { interval, relations } of phases) {
          const feet = new Set<string>();
          for (const index of relations) {
            const id = staging.statements[index]!.address.path.at(-1)!;
            feet.add(id.startsWith("left") ? "left" : "right");
            if (id.includes("Heel") && !previous.has(index)) {
              assert.ok(id.startsWith(heels.length % 2 === 0 ? "left" : "right"), id);
              heels.push(interval.start);
            }
          }
          assert.ok(feet.size > 0);
          if (feet.size === 2) both += interval.end - interval.start;
          previous = new Set(relations);
        }
        assert.equal(heels.length, 5);
        for (const [i, time] of heels.entries()) assert.ok(Math.abs(time - i * period / 2) <= 0.001);
        // Five half-strides each include 0.12 periods of simultaneous stance.
        assert.ok(Math.abs(both / phases.at(-1)!.interval.end - 0.24) <= 0.01);
      });
    });

  for (const height of [1.655, 1.42])
    test(`each quarter stride changes the bearing hooves at ${height} m with ${variant}`, () => {
      withTimed(createHorseWalk(height, variant), ({ staging, schedule: { seconds, missed } }) => {
        const { phases } = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds, missed }));
        const period = 0.904 * Math.sqrt(height / 1.655);
        const order = ["leftFore", "rightHind", "rightFore", "leftHind"];
        for (const { interval, relations } of phases) {
          const middle = (interval.start + interval.end) / (2 * period);
          const expected = order.filter((leg, i) => {
            const elapsed = (middle + 1 - i / 4) % 1;
            return elapsed * 0.904 < (leg.endsWith("Fore") ? 0.54 : 0.563);
          });
          const actual = Array.from(relations, (index) =>
            staging.statements[index]!.address.path.at(-1)!.replace(/(Stands|Before|After)$/u, ""));
          assert.deepEqual(actual.sort(), expected.sort(), String(middle));
          assert.ok(actual.length === 2 || actual.length === 3);
        }
        assert.ok(Math.abs(phases.at(-1)!.interval.end / period - (0.75 + 0.563 / 0.904)) <= 1e-9);
      });
    });
}

/** What a case states of a staging: moments are numbers, and 0 and 1 are the begin and the end. */
interface IStagingParts {
  /** The bodies. One is free, has no coordinate and exists all the time, unless it says otherwise. */
  readonly bodies: readonly (Partial<Pick<IAutoMovieResolvedBody, "fixed" | "from" | "to">> & { readonly id: string; readonly driven?: boolean })[];
  readonly statements: readonly IAutoMovieResolvedStatement[];
  readonly seconds: readonly number[];
}
/** One frame that is rigid in the root of a body. */
const frame = (body: number): IAutoMovieResolvedFrame => ({
  type: "fixed", body, link: 0, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
});
/** One statement over an interval, or at a moment when both numbers are the same. */
const stated = (
  id: string, from: number, to: number, bodies: readonly number[], statement: object, more: Partial<IAutoMovieResolvedStatement> = {},
): IAutoMovieResolvedStatement => ({
  address: { path: [id], passes: [] }, from, to, cuts: Int32Array.of(),
  statement: { id, ...statement } as unknown as IAutoMovieResolvedStatement["statement"],
  frames: bodies.map(frame), bodies: Int32Array.of(), sets: [], statements: Int32Array.of(), moments: Int32Array.of(from, to), coordinates: [], rank: null,
  ...more,
});
/** A relation in which body `a` bears body `b`. */
const holds = (id: string, from: number, to: number, a: number, b: number, more: object = {}): IAutoMovieResolvedStatement =>
  stated(id, from, to, [a, b], { type: "relation", ...more });
const push = (id: string, at: number, body: number): IAutoMovieResolvedStatement =>
  stated(id, at, at, [body, -1], { type: "influence", law: { type: "impulse" } });
const divide = ({ bodies, statements, seconds }: IStagingParts, time = 1e-3, cut = AutoMovieKinematicsPhaseCut.cut): IAnswer => {
  const staging = {
    staging: { tolerance: { distance: 0.005, angle: 0.5, time } },
    bodies: bodies.map(({ id, fixed = false, from = 0, to = 1, driven = false }) => ({ id, fixed, from, to, start: null, rig: { coordinates: driven ? [{}] : [] } })),
    moments: seconds.map(() => ({ statement: null, side: "at", second: null, between: null, shift: 0 })),
    statements,
  } as unknown as IAutoMovieResolvedStaging;
  return cut({ staging, seconds: Float64Array.from(seconds), missed: [] });
};
const ground = { id: "ground", fixed: true };

test.each([false, true])("only the pair releasing the base can retake it across a gap, reversed %s", (reverse) => {
  const pairs = ["out", "back"].map((id) => ({ id, base: "load", pair: "A" }));
  const cut = AutoMovieKinematicsPhaseCut.bind(AutoMovieKinematicsPhaseCut.bindAttachments(pairs));
  const snapshot = AutoMovieKinematicsPhaseCut.bindAttachments(pairs);
  pairs[1]!.pair = "other port";
  const edited = AutoMovieKinematicsPhaseCut.bindAttachments(pairs);
  pairs[1]!.pair = "A";
  const edge = (id: string, from: number, to: number, more = {}) =>
    holds(id, from, to, id.startsWith("other") ? 2 : 0, 1, { meet: "frames", lead: 1, ...more });
  const read = (rows: IAutoMovieResolvedStatement[], answer = cut) => divide({
    bodies: [ground, { id: "load" }, { id: "other", fixed: true }],
    seconds: [0, 4, 1, 2, 3], statements: reverse ? [...rows].reverse() : rows,
  }, 1e-3, answer);
  const out = edge("out", 0, 2);
  const back = edge("back", 3, 1);
  const missing = (answer: IAnswer) => refuseStaged(answer).map(({ kind, value }) => [kind, value]);
  const gap = [["missing", 1]];
  const clean = acceptStaged(read([out, back]));
  assert.deepEqual(relationsOf(clean), reverse ? [[1], [], [0]] : [[0], [], [1]]);
  assert.deepEqual(acceptStaged(read([out, back], snapshot)), clean);
  assert.deepEqual(missing(read([out, back], edited)), gap);
  assert.deepEqual(acceptStaged(read([out, back], AutoMovieKinematicsPhaseCut.bindAttachments(pairs))), clean);
  assert.deepEqual(missing(read([out, back], AutoMovieKinematicsPhaseCut.bindAttachments([...pairs, pairs[0]!]))), gap);
  assert.deepEqual(missing(read([edge("other", 0, 2), edge("out", 3, 4), edge("back", 4, 1)])), gap);
  assert.deepEqual(missing(read([out, edge("other", 2, 3), edge("back", 4, 1)])), gap);
  const interrupted = [out, edge("other", 3, 4), edge("back", 5, 1)];
  const errors = refuseStaged(divide({
    bodies: [ground, { id: "load" }, { id: "other", fixed: true }],
    seconds: [0, 7, 1, 2, 3, 5], statements: reverse ? [...interrupted].reverse() : interrupted,
  }, 1e-3, cut));
  assert.deepEqual(errors.map(({ kind, value }) => [kind, value]), [["missing", 1], ["missing", 2]]);
  assert.deepEqual(missing(read([out, edge("other", 3, 1)])), gap);
  acceptStaged(read([out, edge("other", 0, 2), edge("otherAgain", 3, 1), back]));
  acceptStaged(read([edge("other", 0, 2), edge("back", 3, 1, { begin: { over: 0 } })]));
  acceptStaged(read([out, edge("back", 2, 1)]));
  acceptStaged(read([back]));
  assert.deepEqual(missing(read([out, { ...back, address: { path: ["inner", "back"], passes: [] } }])), gap);
  assert.deepEqual(missing(read([out, { ...back, address: { path: ["back"], passes: [1] } }])), gap);
  assert.deepEqual(missing(read([out, back], AutoMovieKinematicsPhaseCut.bindAttachments(
    pairs.map((row) => ({ ...row, base: "ground" })),
  ))), gap);
  assert.deepEqual(missing(read([out, back], AutoMovieKinematicsPhaseCut.bindAttachments(
    [pairs[0]!, { ...pairs[1]!, pair: "different port" }],
  ))), gap);
  assert.deepEqual(missing(read([out, back], (props) => {
    const forged = { ...props, attachmentPairs: pairs };
    return AutoMovieKinematicsPhaseCut.cut(forged);
  })), gap);
  assert.deepEqual(acceptStaged(read([out, back])), clean);
});

test("public play ignores forged attachment fields on the declaration, passes and request", () => {
  const rig = createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const attachmentPairs = ["out", "back"].map((id) => ({ id, pair: "same", base: "load" }));
  const passes = bindPasses();
  const findings: unknown[] = [];
  const request = {
    before: null, continues: null, rig: () => assert.fail("inline rigs"), attachmentPairs,
    passes: {
      ...passes, attachmentPairs,
      cutPhases(props: AutoMovieKinematicsPhaseCut.IProps) {
        const answer = passes.cutPhases(props);
        if (!answer.success) findings.push(answer.errors.map(({ kind, value }) => [kind, value]));
        return answer;
      },
    },
    staging: {
      ...TRIAL_SETTING, id: "forged", end: atMoment("end"), attachmentPairs,
      bodies: [placeBody("parent", rig, {}, true), placeBody("load", rig)],
      statements: [
        ...["start", "release", "return", "end"].map((id, i) => momentAt(id, i)),
        ...attachmentPairs.map(({ id, pair }, i) => ({
          type: "relation" as const, id, attachmentPair: pair,
          during: i === 0 ? spanOf(atMoment("start"), atMoment("release")) : spanOf(atMoment("return"), atMoment("end")),
          a: { type: "body" as const, body: "parent" }, b: { type: "body" as const, body: "load" },
          meet: "frames" as const, lead: 1,
        })),
      ],
    },
  };
  AutoMovieKinematicsStagingPlaying.play(request);
  assert.deepEqual(findings[0], [["missing", 1]]);
});

test("the terminal key absorbs only unkeyed rounding before the last release", () => {
  const end = 1;
  const short = end - 2 ** -53;
  const change = (at: number) => stated("change" + at, at, at, [], {
    type: "set", occurrence: ["yard"], axis: "weather", to: "rain", at: atMoment("change" + at),
  });
  const read = (keys: number[]) => acceptStaged(divide({
    bodies: [ground, { id: "hoof" }], seconds: [0, end, short],
    statements: [holds("stance", 0, 2, 0, 1), ...keys.map(change)],
  }));
  assert.deepEqual([...read([1]).seconds], [0, end, end]);
  assert.deepEqual(relationsOf(read([1])), [[0]]);
  assert.deepEqual([...read([2, 1]).seconds], [0, end, short]);
  assert.deepEqual(relationsOf(read([2, 1])), [[0], []]);
});

test("preserves nearby solved set changes and their aliases before continuation", () => {
  const seconds = [0, 2, 1, 1.006, 1.012, 1.006];
  for (const order of [[2, 3, 4], [2, 4, 3], [3, 2, 4], [3, 4, 2], [4, 2, 3], [4, 3, 2]]) {
    const schedule = acceptStaged(divide({
      bodies: [ground], seconds,
      statements: order.map((at) => stated("change" + at, at, at, [], {
        type: "set", occurrence: ["market"], axis: at === 3 ? "weather" : "stall",
        to: at === 3 ? "rain" : at === 2 ? "open" : "wrecked", at: { type: "instant", id: "at" + at },
      })),
    }, 0.01));
    assert.deepEqual([...schedule.seconds], seconds);
  }
});
/** Numbers from 0 to 1 that are the same in every run. */
const draws = (seed: number): (() => number) => {
  let state = seed;
  return (): number => {
    state = (Math.imul(state, 48271) >>> 0) % 2147483647;
    return state / 2147483647;
  };
};
const relationsOf = ({ phases }: IAutoMovieResolvedSchedule): readonly (readonly number[])[] => phases.map((phase) => [...phase.relations]);

describe("Phases between changes", (): void => {
  test("a boundary observer can interrupt a changed cut without replacing the last answer", () => {
    const given = stateBodies({
      bodies: [], statements: [], instants: { start: 0, middle: 0.5, alias: 0.5, last: 1 },
    });
    const props = { staging: given.staging, seconds: given.seconds, missed: [] };
    const bound = AutoMovieKinematicsPhaseCut.bind(AutoMovieKinematicsPhaseCut.cut);
    const first = bound(props);
    assert.ok(first.success);
    let interrupted = 0;
    const stop = new Error("boundary budget");
    const onBoundary = (): void => {
      if (++interrupted === 2) throw stop;
    };
    assert.equal(bound({ ...props, onBoundary }), first);
    assert.equal(interrupted, 0);
    const edited = { ...props, seconds: props.seconds.map((t) => t === 0.5 ? 0.75 : t) };
    assert.throws(() => bound({ ...edited, onBoundary }), (error) => error === stop);
    assert.equal(interrupted, 2);
    assert.equal(bound(props), first);
    let inserted = 0;
    const count = (): void => { ++inserted; };
    const retried = bound({ ...edited, onBoundary: count });
    assert.deepEqual(retried, AutoMovieKinematicsPhaseCut.cut(edited));
    assert.equal(inserted, 3);
    assert.equal(bound({ ...edited, onBoundary }), retried);
    assert.equal(interrupted, 2);
    assert.deepEqual(bound({ ...props, onBoundary: count }), first);
    assert.equal(inserted, 6);
  });

  test("a bound phase cut reuses a reading until a clock edit and handles undo", () => {
    const staging = acceptStaged(readStaged(EXCAVATOR_DIGS_STAGING));
    const seconds = Float64Array.from(staging.moments, (moment, i) => i === 0 ? 0 : moment.second ?? 6);
    const props = { staging, seconds, missed: [] };
    let calls = 0;
    const cut = AutoMovieKinematicsPhaseCut.bind((one) => {
      ++calls;
      return AutoMovieKinematicsPhaseCut.cut(one);
    });
    const first = cut(props);
    assert.equal(cut(props), first);
    assert.equal(calls, 1);
    const end = seconds[1]!;
    seconds[1] = end + 1;
    assert.deepEqual(cut(props), AutoMovieKinematicsPhaseCut.cut(props));
    seconds[1] = end;
    assert.deepEqual(cut(props), first);
    assert.equal(calls, 3);
  });
  /** Seconds for a staging whose instants are given by name; every other moment gets the end. */
  const seconds = (staging: IAutoMovieResolvedStaging, named: Readonly<Record<string, number>>, end: number): Float64Array =>
    Float64Array.from(staging.moments, (moment, index) => {
      if (index === 0) return 0;
      const name: string = moment.statement?.path.at(-1) ?? "";
      return moment.second ?? named[name] ?? end;
    });
  const cut = (staging: IAutoMovieResolvedStaging, named: Readonly<Record<string, number>>, end: number): IAnswer =>
    AutoMovieKinematicsPhaseCut.cut({ staging, seconds: seconds(staging, named, end), missed: [] });

  test("phases follow each other without a gap and differ in what holds", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(PERSON_LIFTS_STAGING));
    const { phases } = acceptStaged(cut(staging, { taken: 1, lifted: 1.2, raised: 2 }, 3));
    assert.equal(phases[0]?.interval.start, 0);
    assert.equal(phases.at(-1)?.interval.end, 3);
    phases.slice(1).forEach((phase, index) => {
      assert.equal(phase.interval.start, phases[index]?.interval.end);
      assert.notDeepEqual([...phase.relations], [...(phases[index]?.relations ?? [])]);
    });
    assert.deepEqual(phases.map((phase) => phase.relations.length), [3, 4, 3]);
  });

  test("two moments within the tolerance make one cut", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(PERSON_LIFTS_STAGING));
    const { phases } = acceptStaged(cut(staging, { taken: 1, lifted: 1.0004, raised: 2 }, 3));
    assert.equal(phases.length, 2);
  });

  test.each([128, 256])("the %i adjacent keys of a base and a path keep their own seconds", (count) => {
    for (const type of ["base", "path"]) {
      const begin = 2 ** 42;
      const end = begin + count / 1024;
      const times = [0, end, ...Array.from({ length: count + 1 }, (_, i) => begin + i / 1024)];
      const moments = Int32Array.from([2, 1, ...times.slice(2).map((_, i) => i + 2)]);
      let reads = 0;
      const keyed = {
        ...stated("keyed", 2, 1, [0], { type, pace: { type: "keyed" } }),
        get moments() { ++reads; return moments; },
      };
      const answer = acceptStaged(divide({ bodies: [ground], statements: [keyed], seconds: times }));
      assert.deepEqual([...answer.seconds], times);
      assert.ok(reads > 0 && reads <= 8, String(reads));
      // Merely sampling keyed motion makes no new contact phases.
      assert.equal(answer.phases.length, 1);
    }
  });

  test("a time without a contact is a phase of its own", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({
      ...EXCAVATOR_DIGS_STAGING,
      statements: EXCAVATOR_DIGS_STAGING.statements.map((statement): IAutoMovieStagingStatement =>
        statement.type === "relation"
          ? { ...statement, during: { type: "interval", from: { type: "instant", id: "turned" }, to: null } }
          : statement),
    }));
    const { phases } = acceptStaged(cut(staging, { dug: 7 }, 7));
    assert.deepEqual(phases.map((phase) => phase.relations.length), [0, 2]);
  });

  test("an interval that ends before it begins is in no phase, and the others stay", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(PERSON_LIFTS_STAGING));
    assert.ok(refuseStaged(cut(staging, { taken: 2, lifted: -1, raised: 3 }, 4)).length > 0);
    const parts = { bodies: [ground, { id: "table" }, { id: "vase", from: 3, to: 2 }], seconds: [0, 4, 1, 3] };
    const answer = divide({ ...parts, statements: [holds("stands", 0, 1, 0, 1), holds("back", 3, 2, 0, 1), holds("bears", 0, 1, 1, 2)] });
    // The time of the vase is told once, and not again by what needs it.
    assert.deepEqual(refuseStaged(answer).map(({ kind }) => kind), ["conflict", "conflict"]);
    assert.deepEqual(missStaged(answer).value.phases, [{ interval: { start: 0, end: 4 }, from: 0, to: 1, relations: Int32Array.of(0, 2) }]);
  });

  test("moments that nearly agree get one second to the last bit", (): void => {
    const { seconds, phases } = acceptStaged(divide({
      bodies: [ground, { id: "ball" }],
      statements: [holds("rests", 0, 2, 0, 1), holds("again", 4, 1, 0, 1, { begin: { over: 0.1 } }), push("hit", 3, 1)],
      seconds: [0, 2, 0.1 + 0.2, 0.3, 0.3 + 1e-3 / 3],
    }));
    assert.ok(seconds[2] === seconds[3] && seconds[3] === seconds[4]);
    assert.equal(phases[0].interval.end, seconds[2]);
    assert.equal(phases[0].to, 2);
    assert.deepEqual(phases.map((phase) => [...phase.relations]), [[0], [1]]);
  });

  test("a chain of near moments does not grow without end", (): void => {
    const statements = [holds("a", 0, 1, 0, 1), holds("b", 2, 1, 0, 1), holds("c", 3, 1, 0, 1)];
    const { seconds, phases } = acceptStaged(divide({ bodies: [ground, { id: "table" }], statements, seconds: [0, 1, 0.9e-3, 1.8e-3] }));
    assert.deepEqual([...seconds], [0, 1, 0, 1.8e-3]);
    assert.deepEqual(phases.map((phase) => [...phase.relations]), [[0, 1], [0, 1, 2]]);
  });

  test("random lists give phases without a gap that tell at any second what holds", (): void => {
    const draw = draws(11);
    const least = 1e-3 * (1 - 1 / 512);
    for (let list = 0; list < 1000; ++list) {
      const last = 20e-3 * (1 + draw());
      const seconds = [0, last, ...Array.from({ length: 40 }, () => last * draw())];
      const statements: IAutoMovieResolvedStatement[] = [];
      for (let one = 0; one < 25; ++one) {
        const from = 2 + Math.floor(40 * draw());
        const to = draw() < 0.2 ? 1 : 2 + Math.floor(40 * draw());
        if (seconds[from] + 1e-3 > seconds[to]) continue;
        statements.push(holds(`${one}`, from, to, 0, 1));
      }
      const { seconds: found, phases } = acceptStaged(divide({ bodies: [ground, { id: "leg", driven: true }], statements, seconds }));
      assert.equal(phases[0].interval.start, 0);
      assert.equal(phases[phases.length - 1].interval.end, last);
      phases.forEach(({ interval, from, to }, at) => {
        assert.ok(interval.end - interval.start >= least);
        assert.ok(found[from] === interval.start && found[to] === interval.end);
        if (at > 0) assert.ok(interval.start === phases[at - 1].interval.end);
      });
      seconds.forEach((second, moment) => assert.ok(Math.abs(found[moment] - second) < 1e-3));
      for (let ask = 0; ask < 20; ++ask) {
        const second = last * draw();
        const phase = phases.find(({ interval }) => interval.start <= second && second < interval.end);
        const plain = statements.flatMap(({ from, to }, index) =>
          (found[from] <= second && !(found[to] <= second) ? [index] : []));
        assert.deepEqual([...(phase?.relations ?? [])], plain);
      }
    }
  });

  test("the order of the statements changes nothing but their numbers", (): void => {
    const statements = [holds("a", 0, 2, 0, 1), holds("b", 2, 1, 0, 1), holds("c", 3, 1, 0, 1)];
    const parts = { bodies: [ground, { id: "table" }], seconds: [0, 4, 1, 2] };
    const plain = relationsOf(acceptStaged(divide({ ...parts, statements })));
    const turned = relationsOf(acceptStaged(divide({ ...parts, statements: [...statements].reverse() })));
    assert.deepEqual(turned.map((phase) => phase.map((index) => 2 - index).reverse()), plain);
  });

  test("an interval as long as the tolerance is never refused", (): void => {
    const draw = draws(3);
    for (let one = 0; one < 200; ++one) {
      const from = 100 * draw();
      const seconds = [0, 200, from, from + 1e-3 * (1 - draw() / 1024)];
      assert.equal(acceptStaged(divide({ bodies: [ground, { id: "foot" }], statements: [holds("touches", 2, 3, 0, 1)], seconds })).phases.length, 3);
    }
  });

  test("stated shares of one load are 1 at most", (): void => {
    const share = (value: number): object => ({ load: { type: "share", share: value } });
    const lift = (left: number, right: number): IAnswer => divide({
      bodies: [ground, { id: "beam" }, { id: "crane" }, { id: "other crane" }], seconds: [0, 4],
      // Each crane stands on the ground with its whole load, which is not the one of the beam.
      statements: [
        holds("stands", 0, 1, 0, 2, share(1)), holds("other stands", 0, 1, 0, 3, share(1)),
        holds("lifts", 0, 1, 2, 1, share(left)), holds("other lifts", 0, 1, 3, 1, share(right)),
      ],
    });
    acceptStaged(lift(0.6, 0.4));
    acceptStaged(lift(0.1 + 0.2, 0.7));
    const errors = refuseStaged(lift(0.6, 0.5));
    assert.equal(errors.length, 1);
    assert.equal(errors[0].kind, "conflict");
    assert.ok(Math.abs(Number(errors[0].value) - 1.1) < 1e-12);
    for (const word of ["lifts", "other lifts", "beam"]) assert.ok(errors[0].reason.includes(word));
    assert.deepEqual(relationsOf(missStaged(lift(0.6, 0.5)).value), [[0, 1, 2, 3]]);
  });

  test("a body that changes hands is never without one, unless its fall is meant", (): void => {
    const pass = (
      again: number, more: object = {}, others: readonly IAutoMovieResolvedStatement[] = [], driven = false,
    ): IAnswer => divide({
      bodies: [ground, { id: "ball", driven }, { id: "thrower", driven: true }, { id: "catcher", driven: true }],
      seconds: [0, 3, 1, 1.13], statements: [holds("gives", 0, 2, 2, 1), holds("takes", again, 1, 3, 1, more), ...others],
    });
    assert.deepEqual(relationsOf(acceptStaged(pass(2))), [[0], [1]]);
    const [error] = refuseStaged(pass(3));
    assert.equal(error.kind, "missing");
    for (const word of ["ball", "0.13 s", "gives", "takes"]) assert.ok(error.reason.includes(word));
    assert.deepEqual(relationsOf(missStaged(pass(3)).value), [[0], [], [1]]);
    assert.deepEqual(relationsOf(acceptStaged(pass(3, { begin: { over: 0.1 } }))), [[0], [], [1]]);
    // A push at the moment of release means the flight, and one before it does not.
    acceptStaged(pass(3, {}, [push("throws", 2, 1)]));
    assert.equal(refuseStaged(pass(3, {}, [push("shakes", 0, 1)])).length, 1);
    // A body that can move itself is not held by anything while it jumps.
    acceptStaged(pass(3, {}, [], true));
    // A third holder over the gap closes it.
    acceptStaged(pass(3, {}, [holds("lies", 0, 1, 0, 1)]));
  });

  test("a body exists while a statement needs it", (): void => {
    const parts = { bodies: [ground, { id: "glass", to: 2 }], seconds: [0, 3, 2, 1] };
    const [error] = refuseStaged(divide({ ...parts, statements: [holds("stands", 0, 1, 0, 1)] }));
    assert.equal(error.kind, "missing");
    for (const word of ["stands", "glass", "2 s", "3 s"]) assert.ok(error.reason.includes(word));
    assert.deepEqual(relationsOf(missStaged(divide({ ...parts, statements: [holds("stands", 0, 1, 0, 1)] })).value), [[0], [0]]);
    assert.deepEqual(relationsOf(acceptStaged(divide({ ...parts, statements: [holds("stands", 0, 2, 0, 1)] }))), [[0], []]);
    // Where the glass stood at 1 s may be read after it has gone, and where it stood at 3 s may not.
    const held = (moment: number): IAutoMovieResolvedFrame => ({
      type: "derived", of: [frame(1)], bodies: Int32Array.of(), statements: Int32Array.of(), moment,
      rule: { type: "held" } as unknown as Extract<IAutoMovieResolvedFrame, { readonly type: "derived" }>["rule"],
    });
    const looks = (moment: number): IAutoMovieResolvedStatement => stated("looks", 1, 1, [], { type: "goal" }, { frames: [held(moment)] });
    acceptStaged(divide({ ...parts, statements: [looks(3)] }));
    assert.equal(refuseStaged(divide({ ...parts, statements: [looks(1)] })).length, 1);
  });

  test("what waits for a moment that never comes is in no phase, and what ends there stays", (): void => {
    const { phases, seconds } = acceptStaged(divide({
      bodies: [ground, { id: "door" }], seconds: clockSeconds(0, 2, null, 1),
      statements: [holds("opened", 2, 1, 0, 1), holds("shut", 0, 2, 0, 1), holds("late", 1, 2, 0, 1)],
    }));
    assert.deepEqual(relationsOf({ phases, seconds, missed: [] }), [[1]]);
    assert.deepEqual([...seconds.keys()].filter((moment) => seconds[moment] === Infinity), [2]);
  });

  test("a staging whose end is its begin has one phase with all that is stated there", (): void => {
    const { phases } = acceptStaged(divide({ bodies: [ground, { id: "statue" }], seconds: [0, 0], statements: [holds("left", 0, 1, 0, 1), holds("right", 0, 1, 0, 1)] }));
    assert.deepEqual(phases, [{ interval: { start: 0, end: 0 }, from: 0, to: 1, relations: Int32Array.of(0, 1) }]);
  });

  test("a push at one moment cuts, and a wish does not", (): void => {
    const cut = (one: IAutoMovieResolvedStatement): readonly number[] =>
      acceptStaged(divide({ bodies: [ground, { id: "bell" }], seconds: [0, 2, 1], statements: [holds("hangs", 0, 1, 0, 1), one] })).phases.map((phase) => phase.interval.end);
    assert.deepEqual(cut(push("struck", 2, 1)), [1, 2]);
    assert.deepEqual(cut(stated("reaches", 2, 2, [1], { type: "goal" })), [2]);
  });

  test("what reaches out of the staging holds as far as it goes, and is told", (): void => {
    const bodies = [ground, { id: "table" }];
    for (const second of [-1, 5]) {
      const [error, ...others] = refuseStaged(divide({ bodies: [ground], seconds: [0, 4, second], statements: [] }));
      assert.equal(error.kind, "conflict");
      assert.equal(others.length, 0);
      assert.ok(error.reason.includes(`${second} s`));
    }
    // From before to 1 s, from 1 s to behind, over before the begin, begun behind the end, and all along.
    const seconds = [0, 4, -1, 1, 5, -2, 6];
    const statements = [holds("early", 2, 3, 0, 1), holds("late", 3, 4, 0, 1), holds("over", 5, 2, 0, 1), holds("never", 4, 6, 0, 1), holds("all", 2, 4, 0, 1)];
    const answer = divide({ bodies, seconds, statements });
    assert.equal(refuseStaged(answer).length, 4);
    const { phases, seconds: kept } = missStaged(answer).value;
    assert.deepEqual(phases.map(({ interval, relations }) => [interval.start, interval.end, ...relations]), [[0, 1, 0, 4], [1, 4, 1, 4]]);
    assert.deepEqual([...kept], seconds);
    // A still pose shows what holds at its one moment.
    const still = divide({ bodies, seconds: [0, 0, -1, 1, 5, -2, 6], statements });
    assert.deepEqual(relationsOf(missStaged(still).value), [[0, 4]]);
  });

  test("the pass that only measures the last one of a cycle may lie behind the end", (): void => {
    const staging = acceptStaged(readStaged({ ...HORSE_TROTS_STAGING, statements: HORSE_TROTS_STAGING.statements.filter(({ type }) => type === "instant" || type === "cycle") }));
    const times = Float64Array.from(staging.moments, ({ second, statement, side }, moment) => {
      const [name, pass] = [statement?.path.at(-1) ?? "", statement?.passes[0] ?? 0];
      if (moment === 0 || name === "start") return 0;
      // The cycle ends with its last member, half a period after its last pass.
      if (moment === 1 || name === "stop") return 3.9;
      const late: number = name.startsWith("fore-right") || name.startsWith("hind-left") ? 0.35 : 0;
      return second ?? 0.7 * pass + (side === "begin" ? 0 : late + (name.endsWith("-up") ? 0.3 : 0));
    });
    // A share of a pass has a higher number than the two moments that it lies between.
    staging.moments.forEach(({ between }, moment) => {
      if (between !== null) times[moment] = (1 - between.share) * times[between.from] + between.share * times[between.to];
    });
    const behind = [...times.keys()].filter((moment) => (times[moment] ?? 0) > 4);
    assert.equal(behind.length, 1);
    const { phases, seconds } = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds: times, missed: [] }));
    assert.equal(phases.at(-1)?.interval.end, 3.9);
    assert.ok(Math.abs((seconds[behind[0] ?? 0] ?? 0) - 4.2) < 1e-3);
  });

  test("stated shares that change are 1 together at every second", (): void => {
    const changes = (id: string, holder: number, keys: readonly (readonly [moment: number, value: number, rate?: number])[]): IAutoMovieResolvedStatement => ({
      ...holds(id, 0, 1, holder, 1, { load: { type: "share", share: { keys: keys.map(([, value, rate]) => ({ at: null, value, ...(rate === undefined ? {} : { rate }) })) } } }),
      moments: Int32Array.of(0, 1, ...keys.map(([moment]) => moment)),
    });
    const lift = (...shares: readonly IAutoMovieResolvedStatement[]): IAnswer => divide({
      bodies: [ground, { id: "beam" }, { id: "crane" }, { id: "other crane" }], seconds: clockSeconds(0, 4, 2, null), statements: shares,
    });
    const steady = (share: number): IAutoMovieResolvedStatement => holds("steady", 0, 1, 3, 1, { load: { type: "share", share } });
    acceptStaged(lift(changes("rises", 2, [[0, 0.5], [1, 0.8]]), changes("falls", 3, [[0, 0.4], [1, 0.1]])));
    // The whole goes over from one crane to the other, and is the whole at every second.
    acceptStaged(lift(changes("rises", 2, [[0, 0], [1, 1]]), changes("falls", 3, [[0, 1], [1, 0]])));
    // The sum is greatest at the end, at a key in between, and between two equal keys where only the rates tell.
    // There the middle of the cubic lies 4 s times the difference of the rates by 8 above the keys.
    for (const [rising, share, second] of [
      [changes("rises", 2, [[0, 0.5], [1, 0.9]]), 0.2, 4],
      [changes("rises", 2, [[0, 0.2], [2, 0.7], [1, 0.2]]), 0.4, 2],
      [changes("rises", 2, [[0, 0.5, 0.4], [1, 0.5, -0.4]]), 0.2, 2],
    ] as const) {
      const errors = refuseStaged(lift(rising, steady(share)));
      assert.equal(errors.length, 1);
      assert.equal(errors[0].kind, "conflict");
      assert.ok(Math.abs(Number(errors[0].value) - 1.1) < 1e-12);
      for (const word of [`At ${second} s`, "rises", "steady", "beam"]) assert.ok(errors[0].reason.includes(word));
    }
    // A key that never comes is none, and without any key nothing states the share.
    acceptStaged(lift(changes("rises", 2, [[0, 0.5], [3, 0.9]]), steady(0.5)));
    const [error] = refuseStaged(lift(changes("rises", 2, [[3, 0.9]])));
    assert.equal(error.kind, "missing");
    assert.ok(error.reason.includes("rises"));
  });

  test("a called off statement ends at the first cut that comes", (): void => {
    const parts = { bodies: [ground, { id: "crate" }], seconds: clockSeconds(0, 4, 1, 3, 2, null, 2.5) };
    const called = (from: number, to: number, ...cuts: readonly number[]): IAutoMovieResolvedStatement =>
      ({ ...holds("stays", from, to, 0, 1), cuts: Int32Array.from(cuts) });
    const spans = (statement: IAutoMovieResolvedStatement): readonly (readonly number[])[] =>
      acceptStaged(divide({ ...parts, statements: [statement] })).phases
        .flatMap(({ interval, relations }) => (relations.length > 0 ? [[interval.start, interval.end]] : []));
    assert.deepEqual(spans(called(2, 3, 4, 5)), [[1, 2]]);
    assert.deepEqual(spans(called(2, 3, 6, 4)), [[1, 2]]);
    assert.deepEqual(spans(called(2, 3, 5)), [[1, 3]]);
    // An end that never comes gives way to a cut that does, and a cut behind the end changes nothing.
    assert.deepEqual(spans(called(2, 5, 4)), [[1, 2]]);
    assert.deepEqual(spans(called(2, 4, 3)), [[1, 2]]);
    // With a cut at its begin or before, it does not happen.
    assert.deepEqual(spans(called(4, 3, 4)), []);
    assert.deepEqual(spans(called(3, 1, 4)), []);
    // An end before the begin is a mistake when no cut came before.
    assert.equal(refuseStaged(divide({ ...parts, statements: [called(3, 2, 1)] }))[0].kind, "conflict");
  });

  test("a body that is let go by a cut is without a holder from there", (): void => {
    const pass = (more: object): IAnswer => divide({
      bodies: [ground, { id: "crate" }, { id: "crane", driven: true }], seconds: [0, 4, 1, 3],
      statements: [{ ...holds("lifts", 0, 3, 2, 1), cuts: Int32Array.of(2) }, holds("lies", 3, 1, 0, 1, more)],
    });
    const [error] = refuseStaged(pass({}));
    assert.equal(error.kind, "missing");
    for (const word of ["crate", "2 s", "lifts", "lies"]) assert.ok(error.reason.includes(word));
    assert.deepEqual(relationsOf(acceptStaged(pass({ begin: { over: 0.1 } }))), [[0], [], [1]]);
  });
});
