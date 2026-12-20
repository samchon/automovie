import type { IAutoMovieHumanInput } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { M_AVERAGE } from "../../../internal/test/people/M_AVERAGE";
import { motionSession } from "../../../internal/test/motions/humanPerformance";
import { glass, handlingGraspPerformance } from "./handlingGraspPerformance";
import { graspDemand } from "./handlingGraspVerdicts";

test("the rehearsal and the loaded carry share the same actor, stance and route", () => {
  const subject: IAutoMovieHumanInput = {
    type: "human", id: "unregistered",
    location: { file: "packages/motions/src/executable/cases/internal/handlingGraspPerformance.test.ts", line: 11, column: 41 },
    parameters: M_AVERAGE.params,
  };
  const rehearsal = handlingGraspPerformance(subject);
  const loaded = handlingGraspPerformance(subject, {
    place: { x: -0.2, y: 0.9, z: 0.4 },
    target: { x: -0.2, y: 0.95, z: 1 },
    lift: 0.1,
  });
  const empty = rehearsal.performers[0]!;
  const actor = loaded.performers[0]!;
  assert.deepEqual(empty.source, actor.source);
  assert.equal(empty.seed, actor.seed);
  assert.deepEqual(empty.actions, [actor.actions[0], actor.actions[2]]);
  assert.deepEqual(actor.actions.map(({ id }) => id),
    ["stand", "pickUp", "walk", "putDown", "rest"]);
  const walk = actor.actions[2]?.bindings[0];
  assert.ok(walk && walk.type === "human");
  const route = walk.binding?.operands?.route;
  assert.ok(route && route.type === "travel");
  assert.deepEqual(route.props.steps, {
    lead: "left", length: 0.3, period: 0.5, swing: 0.8, lift: 0.06,
  });
  assert.equal(route.props.pace, undefined);
  assert.deepEqual(rehearsal.props, []);
  assert.equal(loaded.props?.[0]?.id, "bottle");
  assert.equal(glass.transform.position.y, 0.095);
  assert.equal(glass.radius, 0.035);
  // Survey tapes alone supply neither a registered hand nor its fingertip frames.
  const result = motionSession().motion.prepare(loaded, graspDemand);
  assert.equal(result.success, false);
  assert.ok(result.errors.length > 0);
});
