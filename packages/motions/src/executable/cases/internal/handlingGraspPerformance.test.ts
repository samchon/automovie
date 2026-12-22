import type { IAutoMovieHumanInput } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { M_AVERAGE } from "../../../internal/test/people/M_AVERAGE";
import { motionSession } from "../../../internal/test/motions/humanPerformance";
import { handlingGraspPerformance } from "./handlingGraspPerformance";
import { handlingGraspVerdicts } from "./handlingGraspVerdicts";

test("the rehearsal and the loaded carry share the same actor, stance and route", () => {
  const subject: IAutoMovieHumanInput = {
    type: "human", id: "unregistered",
    location: { file: "packages/motions/src/executable/cases/internal/handlingGraspPerformance.test.ts", line: 11, column: 41 },
    parameters: M_AVERAGE.params,
  };
  const rehearsal = handlingGraspPerformance(subject, undefined);
  const loaded = handlingGraspPerformance(subject, undefined, {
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
  assert.deepEqual(route.props.target, {
    type: "world",
    transform: { position: { x: 0, y: 0, z: 0.6 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  assert.equal(route.props.steps, undefined);
  // A deliberately asymmetric test input distinguishes all five fields.
  // It is never submitted as a measured participant's step.
  const steps = { lead: "right" as const, length: 0.29, period: 0.51, swing: 0.73, lift: 0.041 };
  const timed = handlingGraspPerformance(subject, steps);
  const binding = timed.performers[0]?.actions[1]?.bindings[0];
  assert.ok(binding?.type === "human");
  const travel = binding.binding?.operands?.route;
  assert.ok(travel?.type === "travel");
  assert.deepEqual(travel.props.steps, steps);
  assert.equal(route.props.pace, undefined);
  assert.deepEqual(rehearsal.props, []);
  assert.equal(loaded.props?.[0]?.id, "bottle");
  assert.equal(handlingGraspPerformance.glass.transform.position.y, 0.095);
  assert.equal(handlingGraspPerformance.glass.radius, 0.035);
  // Survey tapes alone supply neither a registered hand nor its fingertip frames.
  const result = motionSession().motion.author.prepare(loaded, handlingGraspVerdicts.demand);
  assert.equal(result.success, false);
  assert.ok(result.errors.length > 0);
});
