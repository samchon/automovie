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
