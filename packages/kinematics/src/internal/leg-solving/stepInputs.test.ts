import assert from "node:assert/strict";
import { test } from "vitest";

import { placeRests } from "../contact-resting/placeRests";
import type { ILooseRequest } from "../loose-running/ILooseRequest";
import { layBase } from "../root-carrying/layBase";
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
import { withLagLeaders } from "./orderRequests";
import { playMovement } from "./playMovement";
import { prepareStepInputs } from "./prepareStepInputs";
import { tellUnplaced } from "./tellUnplaced";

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
