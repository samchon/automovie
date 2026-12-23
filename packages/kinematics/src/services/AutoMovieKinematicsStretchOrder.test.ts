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
  const at = (id: string): IAutoMovieInstantReference => ({ type: "instant", id });
  const goal = (id: string, body: string, to: string, when: string): IAutoMovieStagingStatement => ({
    type: "goal", id, location: PERSON_LIFTS_STAGING.location, when: { type: "moment", at: at(when) },
    aim: { type: "frame", in: { type: "body", body: to, frame: "palm" }, frame: { type: "body", body, frame: "palm" }, hold: {} },
  });
  /** Two bodies of one rig in empty space with some wishes between them. */
  const read = (goals: readonly IAutoMovieStagingStatement[]): IAutoMovieResolvedStaging => {
    const person = PERSON_LIFTS_STAGING.bodies[1];
    assert.ok(person);
    return acceptStaged(readStaged({
      ...PERSON_LIFTS_STAGING, bodies: [{ ...person, id: "one" }, { ...person, id: "two" }], end: at("last"),
      statements: [
        ...[["start", 0], ["early", 1], ["late", 2], ["last", 3]].map(([id, second]): IAutoMovieStagingStatement =>
          ({ type: "instant", id: `${id}`, location: PERSON_LIFTS_STAGING.location, at: { type: "second", second: Number(second) } })),
        ...goals,
      ],
    }));
  };
  const numberOf = (staging: IAutoMovieResolvedStaging, id: string): number => staging.moments.findIndex((moment) => moment.statement?.path.at(-1) === id);
  const order = (
    goals: readonly IAutoMovieStagingStatement[], open: readonly (readonly [moment: string, from: string, to: string])[] = [],
  ): readonly AutoMovieKinematicsStretchOrder.IStep[] => {
    const staging = read(goals);
    return acceptStaged(AutoMovieKinematicsStretchOrder.order({
      staging, schedule: cutStaged(staging, 3), reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })),
      open: open.map(([moment, from, to]) => ({ moment: numberOf(staging, moment), from: numberOf(staging, from), to: numberOf(staging, to) })),
    }));
  };
  const together = (steps: readonly AutoMovieKinematicsStretchOrder.IStep[]): number =>
    Math.max(...steps.map((step) => new Set(step.stretches.map((stretch) => stretch.body)).size));

  test("a target that does not depend on the other comes first", (): void => {
    const steps = order([goal("reaches", "one", "two", "late")]);
    assert.equal(together(steps), 1);
    const place = (body: number): number => steps.findIndex((step) => step.stretches.some((stretch) => stretch.body === body));
    assert.ok(place(1) < place(0));
  });

  test("two that go to each other at one moment are one step", (): void => {
    assert.equal(together(order([goal("reaches", "one", "two", "late"), goal("answers", "two", "one", "late")])), 2);
  });

  test("two that go to each other at different moments follow the time", (): void => {
    const steps = order([goal("reaches", "one", "two", "early"), goal("answers", "two", "one", "late")]);
    assert.equal(together(steps), 1);
    steps.forEach((step, index) => step.after.forEach((before) => assert.ok(before < index)));
  });

  test("a contact whose second is free waits for the target up to its last arrival", (): void => {
    const goals = [goal("reaches", "one", "two", "early")];
    const { moments } = read(goals);
    /** The latest second of the target for which the step of the contact waits. */
    const awaited = (steps: readonly AutoMovieKinematicsStretchOrder.IStep[]): number => {
      const own = steps.find((step) => step.stretches.some((one) => one.body === 0 && moments[one.to]?.second === 1));
      assert.ok(own);
      return Math.max(...[...own.after].flatMap((index) => steps[index]?.stretches ?? []).filter((one) => one.body === 1).map((one) => moments[one.to]?.second ?? 3));
    };
    assert.equal(awaited(order(goals)), 1);
    assert.ok(awaited(order(goals, [["early", "start", "late"]])) >= 2);
  });

  test("a free contact closes no ring between two that go to each other", (): void => {
    const steps = order([goal("reaches", "one", "two", "early"), goal("answers", "two", "one", "late")], [["early", "start", "last"]]);
    steps.forEach((step, index) => step.after.forEach((before) => assert.ok(before < index)));
  });

  test("two that ignore each other have one stretch each", (): void => {
    const steps = order([]);
    assert.equal(steps.length, 2);
    assert.ok(steps.every((step) => step.after.length === 0));
  });
});
