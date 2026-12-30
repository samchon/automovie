import type {
  IAutoMovieInstantReference,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { cutStaged } from "../internal/test/cutStaged";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsStatementReads } from "./AutoMovieKinematicsStatementReads";
import { AutoMovieKinematicsStretchOrder } from "./AutoMovieKinematicsStretchOrder";

describe("Whose movement is settled first", (): void => {
  const { location } = PERSON_LIFTS_STAGING;
  const SECONDS: readonly (readonly [id: string, second: number])[] = [["start", 0], ["early", 1], ["late", 2], ["last", 3]];
  const at = (id: string): IAutoMovieInstantReference => ({ type: "instant", id });
  const goal = (id: string, body: string, to: string, when: string): IAutoMovieStagingStatement => ({
    type: "goal", id, location, when: { type: "moment", at: at(when) },
    aim: { type: "frame", in: { type: "body", body: to, frame: "palm" }, frame: { type: "body", body, frame: "palm" }, hold: {} },
  });
  /** Bodies of one rig in empty space with some statements between them. */
  const read = (between: readonly IAutoMovieStagingStatement[], ids: readonly string[] = ["one", "two"]): IAutoMovieResolvedStaging => {
    const person = PERSON_LIFTS_STAGING.bodies[1];
    assert.ok(person);
    return acceptStaged(readStaged({
      ...PERSON_LIFTS_STAGING, bodies: ids.map((id) => ({ ...person, id })), end: at("last"),
      statements: [...SECONDS.map(([id, second]): IAutoMovieStagingStatement => ({ type: "instant", id, location, at: { type: "second", second } })), ...between],
    }));
  };
  const numberOf = (staging: IAutoMovieResolvedStaging, id: string): number => staging.moments.findIndex((moment) => moment.statement?.path.at(-1) === id);
  type Free = readonly (readonly [moment: string, from: string, to: string])[];
  test("a bound stretch order follows the current reads through a change and its undo", () => {
    const order = AutoMovieKinematicsStretchOrder.bind();
    const original = read([]);
    for (const staging of [original, read([goal("reaches", "one", "two", "early")]), original]) {
      const props = {
        staging, schedule: cutStaged(staging, 3), reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })), open: [],
      };
      const expected = AutoMovieKinematicsStretchOrder.order(props);
      assert.deepEqual(order(props), expected);
      assert.deepEqual(order({ ...props, staging: { ...staging } }), expected);
    }

    // Verify prepareSets work-count reuse across schedule updates on unchanged statements.
    const staging = read([goal("reaches", "one", "two", "early")]);
    const rawReads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
    const spyReads = (counter: () => void) => new Proxy(rawReads, {
      get(target, prop, receiver) {
        if (prop === "statements") counter();
        return Reflect.get(target, prop, receiver);
      },
    });
    let boundReads: number = 0;
    let plainReads: number = 0;
    const boundSpied = spyReads(() => { ++boundReads; });
    const plainSpied = spyReads(() => { ++plainReads; });
    const bound = AutoMovieKinematicsStretchOrder.bind();
    for (const end of [3, 4, 5, 6]) {
      const schedule = cutStaged(staging, end);
      const gotBound = bound({ staging: { ...staging }, schedule, reads: boundSpied, open: [] });
      const gotPlain = AutoMovieKinematicsStretchOrder.order({ staging, schedule, reads: plainSpied, open: [] });
      assert.deepEqual(gotBound, gotPlain);
    }
    // Bound reuses prepareSets across shallow-cloned stagings with updated schedules, avoiding repeated set preparation.
    assert.ok(boundReads < plainReads, `bound ${boundReads} < plain ${plainReads}`);
  });
  const orderOf = (staging: IAutoMovieResolvedStaging, open: Free = []): readonly AutoMovieKinematicsStretchOrder.IStep[] =>
    acceptStaged(AutoMovieKinematicsStretchOrder.order({
      staging, schedule: cutStaged(staging, 3), reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })),
      open: open.map(([moment, from, to]) => ({ moment: numberOf(staging, moment), from: numberOf(staging, from), to: numberOf(staging, to) })),
    }));
  /** The stretches of each step as `[body, first second, last second]`. */
  const spansOf = (staging: IAutoMovieResolvedStaging, steps: readonly AutoMovieKinematicsStretchOrder.IStep[]): readonly (readonly (readonly number[])[])[] => {
    const second = (moment: number): number => staging.moments[moment]?.second ?? 3;
    return steps.map((step) => step.stretches.map(({ body, from, to }) => [body, second(from), second(to)]));
  };
  const spans = (between: readonly IAutoMovieStagingStatement[], open: Free = []): readonly (readonly (readonly number[])[])[] => {
    const staging = read(between);
    return spansOf(staging, orderOf(staging, open));
  };

  test("a target that does not depend on the other comes first, with its whole movement", (): void => {
    assert.deepEqual(spans([goal("reaches", "one", "two", "late")]), [[[1, 0, 3]], [[0, 0, 3]]]);
  });

  test("a held future target orders an independent flight without reversing a causal dependency", () => {
    const ahead = (body: string, to: string): IAutoMovieStagingStatement => {
      const ask = goal("preview-" + body, body, to, "early");
      assert.ok(ask.type === "goal" && ask.aim.type === "frame");
      return { ...ask, aim: { ...ask.aim, in: { type: "held", frame: ask.aim.in, at: at("late") } } };
    };
    const first = ahead("one", "two");
    const reverse = goal("answers", "two", "one", "late");
    assert.deepEqual(spans([first]), [[[1, 0, 3]], [[0, 0, 3]]]);
    assert.deepEqual(spans([first, reverse]), spans([reverse]));
    assert.deepEqual(spans([first, ahead("two", "one")]), spans([]));
    assert.deepEqual(spans([first]), [[[1, 0, 3]], [[0, 0, 3]]]);
  });

  test("two that go to each other at one moment are one step", (): void => {
    assert.deepEqual(spans([goal("reaches", "one", "two", "late"), goal("answers", "two", "one", "late")]), [[[0, 0, 3], [1, 0, 3]]]);
  });

  test("two that go to each other at different moments follow the time", (): void => {
    assert.deepEqual(spans([goal("reaches", "one", "two", "early"), goal("answers", "two", "one", "late")]),
      [[[1, 0, 1]], [[0, 0, 2]], [[1, 1, 3]], [[0, 2, 3]]]);
  });

  test("a push changes the one that is hit behind the contact alone", (): void => {
    const palm = (body: string) => ({ type: "body" as const, body, frame: "palm" });
    assert.deepEqual(spans([goal("strikes", "one", "two", "early"), {
      type: "influence", id: "pushes", location, when: { type: "moment", at: at("early") },
      law: { type: "impulse", at: palm("two"), in: palm("one"), impulse: { x: 0, y: 0, z: 5 } },
    }]), [[[1, 0, 1]], [[0, 0, 1]], [[0, 1, 3]], [[1, 1, 3]]]);
  });

  test("a contact whose second is free waits for the target up to its last arrival", (): void => {
    const goals = [goal("answers", "two", "one", "early"), goal("reaches", "one", "two", "late")];
    assert.deepEqual(spans(goals), [[[0, 0, 1]], [[1, 0, 2]], [[0, 1, 3]], [[1, 2, 3]]]);
    assert.deepEqual(spans(goals, [["late", "early", "last"]]), [[[0, 0, 1]], [[1, 0, 3]], [[0, 1, 3]]]);
  });

  test("a free contact closes no ring between two that go to each other", (): void => {
    const steps = orderOf(read([goal("reaches", "one", "two", "early"), goal("answers", "two", "one", "late")]), [["early", "start", "last"]]);
    steps.forEach((step, index) => step.after.forEach((before) => assert.ok(before < index)));
    assert.ok(steps.every((step) => step.stretches.length === 1));
  });

  test("one that acts behind a free contact waits for the one that goes there", (): void => {
    const staging = read([
      { type: "instant", id: "touched", location, bounds: [{ after: at("start"), least: 0.5 }] },
      { type: "instant", id: "answered", location, bounds: [{ after: at("touched"), least: 0.5 }] },
      goal("reaches", "one", "two", "touched"),
      {
        type: "goal", id: "moves", location, when: { type: "moment", at: at("answered") },
        aim: { type: "frame", in: { type: "world" }, frame: { type: "body", body: "three", frame: "palm" }, hold: {} },
      },
    ], ["one", "two", "three"]);
    assert.deepEqual(orderOf(staging, [["touched", "start", "last"]]).map((step) => step.stretches.map(({ body }) => body)), [[1], [0], [2]]);
  });

  test("behind a begin only what is left is ordered, from the moment that was named", (): void => {
    const staging = read([goal("reaches", "one", "two", "early"), goal("answers", "two", "one", "late")]);
    const schedule = cutStaged(staging, 3);
    const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
    const from = (id: string) => acceptStaged(AutoMovieKinematicsStretchOrder.order({ staging, schedule, reads, open: [], begin: numberOf(staging, id) }));
    // What is read at the begin is finished, so nothing waits for it and nobody is cut any more.
    assert.deepEqual(spansOf(staging, from("early")), [[[0, 1, 3]], [[1, 1, 3]]]);
    assert.deepEqual(from("early").map(({ stretches }) => stretches[0]?.from), [numberOf(staging, "early"), numberOf(staging, "early")]);
    assert.ok(from("late").every(({ after }) => after.length === 0));
    assert.deepEqual(spansOf(staging, from("start")), spansOf(staging, orderOf(staging)));
  });

  test("loose things come behind what leads them and before what reads them", (): void => {
    const staging = read([goal("catches", "two", "one", "late")]);
    const readers = Int32Array.of(staging.statements.findIndex(({ address }) => address.path.at(-1) === "catches"));
    const order = (leaders: readonly number[]) => acceptStaged(AutoMovieKinematicsStretchOrder.order({
      staging, schedule: cutStaged(staging, 3), reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })), open: [],
      requests: [{ leaders: Int32Array.from(leaders), readers, from: 0, to: 1 }],
    })).map(({ stretches, runs }) => [stretches.map(({ body }) => body), runs.map(({ request, from, to }) => [request, staging.moments[from]?.second ?? 0, staging.moments[to]?.second ?? 3])]);
    assert.deepEqual(order([0]), [[[0], []], [[], [[0, 0, 3]]], [[1], []]]);
    // Who leads them and catches them at 2 s is one step with them up to there, and leads them on behind it.
    assert.deepEqual(order([1]), [[[0], []], [[1], [[0, 0, 2]]], [[1], []], [[], [[0, 2, 3]]]]);
  });

  /** An addition on a joint of one body that trails the same joint of another one. */
  const trail = (id: string, body: string, leader: string, from: string, to: string, delay?: number): IAutoMovieStagingStatement => {
    const of = (one: string) => ({ body: one, of: "forearm" });
    return {
      type: "addition", id, location, during: { type: "interval", from: at(from), to: at(to) }, ramp: 0,
      on: [{ type: "coordinate", coordinate: of(body), factor: 1, ...(delay === undefined ? {} : { delay }) }],
      law: { type: "lag", of: of(leader), delay: 0.2 },
    };
  };

  test("a body that trails a joint of another one waits for it, whichever is named first", (): void => {
    assert.deepEqual(spans([trail("follows", "one", "two", "early", "late")]), [[[1, 0, 3]], [[0, 0, 3]]]);
    assert.deepEqual(spans([trail("follows", "two", "one", "early", "late")]), [[[0, 0, 3]], [[1, 0, 3]]]);
  });

  test("two that trail each other are one step, or follow the time when they do it apart", (): void => {
    assert.deepEqual(spans([trail("one-follows", "one", "two", "early", "late"), trail("two-follows", "two", "one", "early", "late")]), [[[0, 0, 3], [1, 0, 3]]]);
    assert.deepEqual(spans([trail("one-follows", "one", "two", "start", "early"), trail("two-follows", "two", "one", "late", "last")]),
      [[[1, 0, 1]], [[0, 0, 3]], [[1, 1, 3]]]);
  });

  test("one that is ahead of what it follows waits for it beyond its own end", (): void => {
    const pair = (delay: number): readonly IAutoMovieStagingStatement[] =>
      [trail("one-follows", "one", "two", "start", "early", delay), goal("reaches", "two", "one", "last")];
    // The second body goes to the first one at 3 s, and is trailed up to 1 s. Half a second ahead it is needed up to the next moment, 2 s.
    assert.deepEqual(spans(pair(0)), [[[1, 0, 1]], [[0, 0, 3]], [[1, 1, 3]]]);
    assert.deepEqual(spans(pair(-0.5)), [[[1, 0, 1]], [[1, 1, 2]], [[0, 0, 3]], [[1, 2, 3]]]);
  });

  test("two that ignore each other have one stretch each", (): void => {
    const steps = orderOf(read([]));
    assert.equal(steps.length, 2);
    assert.ok(steps.every((step) => step.after.length === 0));
  });

  test("whoever is read is finished up to that moment, and a ring ends at one moment", (): void => {
    let state: number = 1;
    const draw = (count: number): number => {
      state = (state * 48271) % 2147483647;
      return state % count;
    };
    const ids: readonly string[] = ["one", "two", "three"];
    for (let round: number = 0; round < 60; ++round) {
      const wishes = Array.from({ length: 1 + draw(6) }, () => {
        const reader: number = draw(3);
        return { reader, body: (reader + 1 + draw(2)) % 3, moment: draw(4) };
      });
      const staging = read(wishes.map(({ reader, body, moment }, index) => goal(`wish-${index}`, ids[reader]!, ids[body]!, SECONDS[moment]![0])), ids);
      const steps = orderOf(staging);
      const placed = spansOf(staging, steps).flatMap((step, index) => step.map(([body, start, end]) => ({ index, body: body!, start: start!, end: end! })));
      steps.forEach((step, index) => {
        assert.ok(step.after.every((before) => before < index));
        assert.equal(new Set(placed.filter((one) => one.index === index).map(({ end }) => end)).size, 1);
      });
      for (const body of ids.keys()) {
        const own = placed.filter((one) => one.body === body);
        assert.deepEqual([own[0]?.start, ...own.map(({ end }) => end)], [...own.map(({ start }) => start), 3]);
        assert.equal(own[0]?.start, 0);
      }
      const stepAt = (body: number, second: number): number =>
        placed.find((one) => one.body === body && second <= one.end && (one.start < second || second === 0))!.index;
      for (const { reader, body, moment } of wishes) assert.ok(stepAt(body, SECONDS[moment]![1]) <= stepAt(reader, SECONDS[moment]![1]), JSON.stringify(wishes));
    }
  });

  test("a staging of one still pose has every body once", (): void => {
    const staging = acceptStaged(readStaged({
      ...PERSON_LIFTS_STAGING, end: at("start"),
      statements: PERSON_LIFTS_STAGING.statements.filter(({ id }) => id === "start" || id.endsWith("stands")),
    }));
    const steps = acceptStaged(AutoMovieKinematicsStretchOrder.order({
      staging, schedule: cutStaged(staging, 0), reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })), open: [],
    }));
    assert.deepEqual(steps.flatMap((step) => step.stretches.map(({ body }) => body)).sort(), [0, 1, 2]);
  });

  test("each body is in one step over the time in which it exists, a thing with the one that carries it", (): void => {
    const staging = acceptStaged(readStaged(PERSON_LIFTS_STAGING));
    const steps = acceptStaged(AutoMovieKinematicsStretchOrder.order({
      staging, schedule: cutStaged(staging, 6), reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })), open: [],
    }));
    assert.deepEqual(steps.map((step) => step.stretches.map((stretch) => stretch.body)), [[0], [1, 2]]);
    assert.deepEqual(steps.map((step) => [...step.after]), [[], [0]]);
    for (const { body, from, to } of steps.flatMap((step) => step.stretches))
      assert.deepEqual([from, to], [staging.bodies[body]?.from, staging.bodies[body]?.to]);
  });
});
