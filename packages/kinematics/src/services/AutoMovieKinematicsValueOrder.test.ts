import type {
  IAutoMovieDirectionKept,
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieResolvedStaging,
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ITimed } from "../internal/leg-solving/ITimed";
import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { cutStaged } from "../internal/test/cutStaged";
import { missStaged } from "../internal/test/missStaged";
import { readStaged } from "../internal/test/readStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { stageSixLegged } from "../internal/test/stageSixLegged";
import { TRIAL_SETTING } from "../internal/test/trial/TRIAL_SETTING";
import { atMoment } from "../internal/test/trial/atMoment";
import { createExcavatorRig } from "../internal/test/trial/createExcavatorRig";
import { facingInto } from "../internal/test/trial/facingInto";
import { meetAt } from "../internal/test/trial/meetAt";
import { momentAt } from "../internal/test/trial/momentAt";
import { offsetFrom } from "../internal/test/trial/offsetFrom";
import { onBody } from "../internal/test/trial/onBody";
import { placeBody } from "../internal/test/trial/placeBody";
import { spanOf } from "../internal/test/trial/spanOf";
import { withTimed } from "../internal/test/trial/withTimed";
import { AutoMovieKinematicsStatementReads } from "./AutoMovieKinematicsStatementReads";
import { AutoMovieKinematicsValueOrder } from "./AutoMovieKinematicsValueOrder";

describe("Order of kept values", (): void => {
  const touching = (sites: readonly number[], shift: number): ReturnType<typeof AutoMovieKinematicsValueOrder.order> => {
    const begin = atMoment("begin");
    return withTimed(stageSixLegged([
      momentAt("begin", 0), momentAt("end", 1),
      ...sites.map((site, index) => meetAt(
        `touch${index}`, spanOf(begin, atMoment("end")),
        offsetFrom(facingInto({ type: "held", frame: onBody("walker", `tip-${site}`), at: begin }),
          { x: shift, y: 0, z: 0 }),
        onBody("walker", `tip-${index}`),
      )),
    ]), ({ staging, schedule, reads }) => AutoMovieKinematicsValueOrder.order({ staging, schedule, reads }));
  };

  test("three contacts that start at their own sites keep one pose together", (): void => {
    const [step, ...others] = acceptStaged(touching([0, 1, 2], 0));
    assert.equal(others.length, 0);
    assert.deepEqual(step?.for.map(({ statement }) => statement), [2, 3, 4]);
    assert.deepEqual(Array.from(step!.statements), []);
  });

  test("exchanged or displaced sites keep their dependency conflict", (): void => {
    for (const answer of [touching([1, 0], 0), touching([0, 1], 0.02)]) {
      assert.deepEqual(refuseStaged(answer).map(({ kind }) => kind), ["conflict"]);
      assert.equal(answer.value.flatMap((one) => one.for).length, 2);
    }
  });

  test("contacts that bound what is there, or keep it from their begin, wait for nothing", (): void => {
    const begin = atMoment("begin");
    const kept: IAutoMovieDirectionKept = { type: "kept", at: begin };
    const all = { x: kept, y: kept, z: kept, turnX: kept, turnY: kept, turnZ: kept };
    const within = (most: number): IAutoMovieDirections => ({ x: { type: "bounded", least: -most, most }, turnY: { type: "bounded", most: 10 }, turnZ: { type: "open" } });
    const machine = (statements: readonly IAutoMovieStagingStatement[]): IAutoMovieStaging => ({
      ...TRIAL_SETTING, id: "machine", end: atMoment("end"), bodies: [placeBody("crane", createExcavatorRig(1), {}, true)], statements,
    });
    for (const [body, sites, stage] of [["walker", ["tip-0", "tip-1"], stageSixLegged], ["crane", ["teeth", "hook"], machine]] as const) {
      /** Two contacts of one body, each with the held place of a site, 0.02 m beside it. */
      const touches = (hold: IAutoMovieDirections, isExchanged: boolean) => withTimed(stage([
        momentAt("begin", 0), momentAt("end", 1),
        ...sites.map((site, index) => meetAt(
          `touch${index}`, spanOf(begin, atMoment("end")),
          offsetFrom(facingInto({ type: "held", frame: onBody(body, isExchanged ? sites[1 - index]! : site), at: begin }), { x: 0.02, y: 0, z: 0 }),
          onBody(body, site), { hold },
        )),
      ]), ({ staging, schedule, reads }) => AutoMovieKinematicsValueOrder.order({ staging, schedule, reads }));
      for (const [hold, isExchanged] of [[within(0.03), false], [all, false], [all, true]] as const)
        for (const step of acceptStaged(touches(hold, isExchanged))) assert.deepEqual(Array.from(step.statements), [], `${body}: ${JSON.stringify(hold)}`);

      // A bound that just leaves out what is there asks for another pose, and so do the directions that are not kept.
      for (const [hold, isExchanged] of [[within(0.01), false], [within(0.03), true], [{ x: kept }, true]] as const)
        assert.deepEqual(refuseStaged(touches(hold, isExchanged)).map(({ kind }) => kind), ["conflict"], `${body}: ${JSON.stringify(hold)}`);
    }
  });

  test("a contact that has kept its site since before decides where a later one begins", (): void => {
    const keeping = (body: string, sites: readonly [string, string]): readonly IAutoMovieStagingStatement[] => [
      momentAt("begin", 0), momentAt("later", 0.5), momentAt("end", 1),
      ...sites.map((name: string, index: number): IAutoMovieStagingStatement => {
        const begin: string = index === 0 ? "begin" : "later";
        const site: IAutoMovieFrameReference = onBody(body, name);
        return meetAt(`touch${index}`, spanOf(atMoment(begin), atMoment("end")), facingInto({ type: "held", frame: site, at: atMoment(begin) }), site);
      }),
    ];
    const machine: IAutoMovieStaging = {
      ...TRIAL_SETTING, id: "machine", end: atMoment("end"),
      bodies: [placeBody("crane", createExcavatorRig(1), {}, true)], statements: keeping("crane", ["teeth", "hook"]),
    };
    for (const staged of [stageSixLegged(keeping("walker", ["tip-0", "tip-1"])), machine]) withTimed(staged, ({ staging, schedule, reads }: ITimed): void => {
      const nameOf = (number: number): string | undefined => staging.statements[number]?.address.path.at(-1);
      const steps = acceptStaged(AutoMovieKinematicsValueOrder.order({ staging, schedule, reads }));
      // At its own begin each touch holds what is there. Half a second later the first one still binds the body.
      assert.deepEqual(steps.map((step) => ({ keeps: step.for.map(({ statement }) => nameOf(statement)), counts: Array.from(step.statements, nameOf) })), [
        { keeps: ["touch0"], counts: [] }, { keeps: ["touch1"], counts: ["touch0"] },
      ]);
    });
  });

  const order = (declared: IAutoMovieStaging): ReturnType<typeof AutoMovieKinematicsValueOrder.order> => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(declared));
    return AutoMovieKinematicsValueOrder.order({
      staging, schedule: cutStaged(staging, 6), reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })),
    });
  };

  test("a direction that is kept needs the moment it was taken at", (): void => {
    const [step, ...others] = acceptStaged(order(PERSON_LIFTS_STAGING));
    assert.equal(others.length, 0);
    assert.equal(step?.for.length, 1);
  });

  test("a staging that keeps nothing has no step", (): void => {
    assert.deepEqual(acceptStaged(order(EXCAVATOR_DIGS_STAGING)), []);
  });

  /** The lift with the turn of the hold kept from another moment, and with more statements. */
  const keeping = (moment: string, ...more: readonly IAutoMovieStagingStatement[]): IAutoMovieStaging => ({
    ...PERSON_LIFTS_STAGING,
    statements: [
      ...PERSON_LIFTS_STAGING.statements.map((statement): IAutoMovieStagingStatement =>
        (statement.type === "relation" && statement.id === "holds"
          ? { ...statement, hold: { turnX: { type: "open" }, turnY: { type: "kept", at: { type: "instant", id: moment } } } } : statement)),
      ...more,
    ],
  });

  test("a value of a later moment is one step, with what holds at that moment", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(keeping("raised")));
    const [step, ...others] = acceptStaged(order(keeping("raised")));
    assert.equal(others.length, 0);
    const names: readonly (string | undefined)[] = Array.from(step?.statements ?? [], (one) => staging.statements[one]?.address.path.at(-1));
    // The crate has left the ground by then, and the wish for its height counts.
    assert.ok(names.includes("high") && names.includes("holds") && names.includes("crate-rests") === false);
  });

  test("opposite nested holds on separate branches keep their own readings", () => {
    const held = (frame: IAutoMovieFrameReference, name: string): IAutoMovieFrameReference =>
      ({ type: "held", frame, at: atMoment(name) });
    for (const reverse of [false, true]) {
      const read = (nested: boolean) => {
        const a = held(onBody("walker", "tip-0"), "begin");
        const b = held(onBody("walker", "tip-1"), "middle");
        const frames = nested ? [held(a, "middle"), held(b, "begin")] : [a, b];
        if (reverse) frames.reverse();
        return acceptStaged(order(stageSixLegged([
          momentAt("begin", 0), momentAt("middle", 1), momentAt("end", 2),
          {
            type: "goal", id: "target", when: { type: "moment", at: atMoment("end") },
            aim: {
              type: "frame", frame: onBody("walker", "tip-2"), hold: {},
              in: { type: "between", members: frames.map((frame) => ({ frame, weight: 1 })) },
            },
          },
        ])));
      };
      const direct = read(false);
      assert.equal(direct.length, 2);
      assert.deepEqual(read(true), direct);
    }
  });

  test("a frame that stays where another kept value puts it comes behind that value", (): void => {
    const held = (id: string, moment: string, when: string): IAutoMovieStagingStatement => ({
      type: "goal", id, when: { type: "moment", at: { type: "instant", id: when } },
      aim: {
        type: "frame", frame: { type: "body", body: "person", frame: "palm" }, hold: {},
        in: { type: "held", frame: { type: "body", body: "person", frame: "palm" }, at: { type: "instant", id: moment } },
      },
    });
    const declared: IAutoMovieStaging = {
      ...PERSON_LIFTS_STAGING,
      statements: [...PERSON_LIFTS_STAGING.statements.filter(({ id }) => id !== "holds" && id !== "high"), held("again", "taken", "lifted"), held("returns", "lifted", "raised")],
    };
    const steps = acceptStaged(order(declared));
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(declared));
    assert.deepEqual(steps.map((step) => step.for.map(({ statement }) => staging.statements[statement]?.address.path.at(-1))), [["again"], ["returns"]]);
  });

  test("two frames that wait for each other are a conflict, and the later one does not count for the first", (): void => {
    const at = { type: "instant" as const, id: "taken" };
    const goal = (id: string, body: string, frame: string, to: string, target: string): IAutoMovieStagingStatement => ({
      type: "goal", id, when: { type: "moment", at },
      aim: { type: "frame", in: { type: "held", frame: { type: "body", body: to, frame: target }, at }, frame: { type: "body", body, frame }, hold: {} },
    });
    const statements = [...PERSON_LIFTS_STAGING.statements, goal("one", "person", "palm", "crate", "handle"), goal("two", "crate", "handle", "person", "palm")];
    const declared: IAutoMovieStaging = { ...PERSON_LIFTS_STAGING, statements };
    const answer = order(declared);
    const errors = refuseStaged(answer);
    assert.deepEqual(errors.map(({ kind }) => kind), ["conflict"]);
    for (const name of ["one", "two"]) assert.ok(errors[0]?.reason.includes(name));
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(declared));
    const nameOf = (number: number): string | undefined => staging.statements[number]?.address.path.at(-1);
    const steps = missStaged(answer).value.map((step) => ({
      keeps: step.for.map(({ statement }) => nameOf(statement)), counts: Array.from(step.statements, nameOf),
    }));
    const [first, second] = ["one", "two"].map((name) => steps.findIndex(({ keeps }) => keeps.includes(name)));
    assert.ok(first !== undefined && second !== undefined && first >= 0 && first < second);
    assert.ok(steps[first]?.counts.includes("two") === false && steps[second]?.counts.includes("one"));

    // Edit and restore parity on cyclic conflicts.
    const restored = order(declared);
    assert.deepEqual(restored, answer);
    const acyclic = acceptStaged(order(PERSON_LIFTS_STAGING));
    assert.deepEqual(acceptStaged(order(PERSON_LIFTS_STAGING)), acyclic);
  });
});
