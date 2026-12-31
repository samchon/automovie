import assert from "node:assert/strict";
import { test } from "vitest";

import { holdRest } from "../contact-resting/holdRest";
import { placeRests } from "../contact-resting/placeRests";
import type { ILooseRequest } from "../loose-running/ILooseRequest";
import { layBase } from "../root-carrying/layBase";
import { prepareRoots } from "../root-carrying/prepareRoots";
import { rootSections } from "../root-carrying/rootSections";
import { acceptStaged } from "../test/acceptStaged";
import { drawRig } from "../test/drawRig";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { beginChanged } from "./beginChanged";
import { playMovement } from "./playMovement";
import { prepareStepInputs } from "./prepareStepInputs";
import { tellUnplaced } from "./tellUnplaced";
import { withLagLeaders } from "./withLagLeaders";
test.each([12, 24])("lagged steps visit the members of %i independent runs once", (count) => {
  let visits = 0;
  const requests: ILooseRequest[] = Array.from({ length: count }, (_, body) => {
    const part = { body, link: null, loose: body % 2 ? 0 : null };
    return {
      readers: new Int32Array(), leaders: body % 2 ? Int32Array.of(body - 1) : new Int32Array(),
      from: 0, to: 1, members: [{ get part() { ++visits; return part; }, from: 0, to: 1 }],
    };
  });
  const ordered = withLagLeaders(requests, count, ({ loose }) => loose !== null);
  for (const [i, request] of ordered.entries())
    assert.deepEqual([...request.leaders], i % 2 ? [i - 1, count + i - 1] : []);
  assert.equal(visits, count);
});

test.each([4, 8])("independent frame holds refresh only their own giver among %i bodies", (count) => {
  const read = restingBodies(count);
  let holders = 0;
  const watched = new Proxy(read.holders, {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/.test(key)) ++holders;
      return Reflect.get(target, key, receiver);
    },
  });
  let timed = prepareRoots({ ...read, holders: watched, roots: undefined });
  assert.equal(holders, count);
  const renew: (current: typeof read, changed: readonly number[]) => typeof read = prepareRoots;
  for (let index = 2; index < count + 2; ++index) {
    const statements = timed.staging.statements.slice();
    statements[index] = holdRest(statements[index]!, new Float64Array(6));
    const staging = { ...timed.staging, statements };
    timed = renew({ ...timed, staging }, [index]);
    assert.deepEqual(timed.roots!.sections, rootSections({ ...read, staging }, true));
  }
  // The clock and holders never changed. Only the six directions did.
  assert.equal(holders, count);
});

test.each([12, 24])("independent steps visit the declarations and sections of %i bodies once", (count) => {
  const bodies = Array.from({ length: count }, (_, i) => placeBody("b" + i, drawRig([-1])));
  const read = timeStaging({
    ...TRIAL_SETTING, id: "independent", end: atMoment("end"), bodies,
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      ...bodies.map(({ id }) => ({
        type: "relation" as const, id: "hold" + id, meet: "frames" as const,
        a: { type: "world" as const }, b: onBody(id), during: spanOf(atMoment("begin")),
      })),
    ],
  });
  const movement = acceptStaged(playMovement(read, {
    ...acceptStaged(layBase(read)), led: [], corrections: [], masses: [],
  }));
  const visits = { statements: 0, roots: 0 };
  const watched = <T>(items: readonly T[], key: keyof typeof visits) => new Proxy(items, {
    get(target, property, receiver) {
      if (typeof property === "string" && /^\d+$/.test(property)) ++visits[key];
      return Reflect.get(target, property, receiver);
    },
  });
  const staging = { ...read.staging, statements: watched(read.staging.statements, "statements") };
  const roots = { staging, schedule: read.schedule, holders: read.holders, ways: read.ways,
    sections: watched(rootSections(read, true), "roots") };
  const timed = { ...read, staging, roots };
  assert.equal(timed.steps.length, count);
  const inputs = prepareStepInputs(timed);
  for (const [step, input] of inputs.entries()) {
    assert.equal(acceptStaged(beginChanged(timed, movement, step, null, input)).movement, movement);
    assert.equal(acceptStaged(placeRests(timed, movement, step, input)), timed);
    tellUnplaced(timed, step, [], input);
  }
  assert.ok(visits.statements <= 6 * staging.statements.length && visits.roots <= 2 * roots.sections.length,
    JSON.stringify(visits));
});

function restingBodies(count: number) {
  const bodies = Array.from({ length: count }, (_, i) => placeBody("b" + i, drawRig([-1])));
  return timeStaging({
    ...TRIAL_SETTING, id: "settle", end: atMoment("end"), bodies,
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      ...bodies.map(({ id }) => ({
        type: "relation" as const, id: "rest" + id, meet: "frames" as const,
        a: { type: "world" as const }, b: onBody(id), during: spanOf(atMoment("begin")),
        hold: { x: { type: "rested" as const } },
      })),
    ],
  });
}

test.each([4, 8])("only the initial root list changes as %i frame holds settle", (count) => {
  const read = restingBodies(count);
  let sections = 0;
  const watch = (one: typeof read) => ({
    ...one,
    roots: {
      ...one.roots!,
      sections: new Proxy(one.roots!.sections, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++sections;
          return Reflect.get(target, key, receiver);
        },
      }),
    },
  });
  let visits = 0;
  const plan = prepareStepInputs.forPlay(watch(read));
  const renew: (one: typeof read, step: number) => void = plan.renew;
  assert.equal(sections, count);
  assert.equal(plan.inputs.flatMap((one) => one.unplaced).length, count);
  const statements = read.staging.statements.slice();
  for (let index = 2; index < count + 2; ++index) {
    statements[index] = holdRest(statements[index]!, new Float64Array(6));
    const timed = prepareRoots({ ...read, staging: { ...read.staging, statements: statements.slice() } });
    const watched = new Proxy(timed.staging.statements, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++visits;
        return Reflect.get(target, key, receiver);
      },
    });
    const staging = { ...timed.staging, statements: watched };
    const step = plan.inputs.findIndex((one) => one.relations.includes(index));
    renew(watch({ ...timed, staging, roots: { ...timed.roots!, staging } }), step);
    assert.deepEqual(plan.inputs, prepareStepInputs(timed));
  }
  assert.equal(visits, 0);
  // One initial inventory and at most the changed first giver per hold.
  assert.ok(sections <= 2 * count, JSON.stringify({ sections, renewals: sections - count }));
  assert.deepEqual(plan.inputs.flatMap((one) => one.unplaced), []);
});

test.each([4, 8])("each of %i independent rests places just its own row and reports its warning", (count) => {
  const read = restingBodies(count);
  const movement = acceptStaged(playMovement(read, {
    ...acceptStaged(layBase(read)), led: [], corrections: [], masses: [],
  }));
  const answers: number[] = [];
  const warnings: string[] = [];
  let rows = 0;
  let timed: typeof read = {
    ...read,
    passes: {
      ...read.passes,
      placeContacts(unit, props) {
        // Count inside the service as well as at its boundary. A discarded
        // neighbour costs a span read even if its answer is later filtered.
        const statements = props.staging.statements.map((one) => ({
          ...one,
          get from() { if (one.statement.type === "relation") ++rows; return one.from; },
        }));
        const result = read.passes.placeContacts(unit, { ...props, staging: { ...props.staging, statements } });
        answers.push(...result.value.map(({ statement }) => statement));
        return result;
      },
      tell(finding) { warnings.push(finding.reason); },
    },
  };
  const plan = prepareStepInputs.forPlay(timed);
  const required: number[] = [];
  for (const [step, input] of plan.inputs.entries()) {
    assert.equal(input.relations.length, 1);
    const number = input.relations[0]!;
    required.push(number);
    const previous = timed.staging.statements[number]!;
    timed = acceptStaged(placeRests(timed, movement, step, input, plan.neighbours));
    assert.deepEqual(timed.staging.statements[number], holdRest(previous, new Float64Array(6)));
  }
  // No two frames share an end. Each consumes a single span and has
  // exactly one missing rest site to report, in consumption order.
  assert.deepEqual({ rows, answers: answers.length, warnings: warnings.length },
    { rows: count, answers: count, warnings: count });
  assert.deepEqual(answers, required);
  for (const [index, number] of required.entries())
    assert.ok(warnings[index]!.includes(read.staging.statements[number]!.address.path.join("/")));
});
