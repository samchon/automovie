import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanApparatus,
  AutoMovieMotionHumanFlight,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/**
 * Keep the settled trampoline contact at the authored recovery cut.
 *
 * Scenarios:
 * 1. Two flights publish ordered cues and shared final bed support.
 * 2. Ending the same bout before the last landing settles refuses.
 */
export async function test_motions_exercise_trampoline_template_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const height: number = standing.entry.feet.left.ankle.y -
    body.rest[AutoMovieEngineBoneIndex.leftFoot]!.y;
  const params: IAutoMovieMotionHumanFlight.IBed = {
    bed: { type: "root", entity: "bed" },
    stiffness: { linear: 5000, cubic: 40000 },
    keep: 0.5,
    push: 0.25,
    apex: 0.3,
    count: 2,
  };
  const entry = {
    props: [
      {
        subject: "bed",
        frame: {
          position: { x: 0, y: height, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        points: {},
      },
    ],
  };
  const staged = motionActionContext(body, params, entry);
  const { duration }: IAutoMovieMotionHumanFlight.IBounced =
    AutoMovieMotionHumanFlight.bounced(staged, params);
  const seconds: number = duration + 0.25;
  const context = motionActionContext(body, { ...params, seconds }, entry);
  const plan: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanApparatus.trampolineBounce(context);
  assert.equal(plan.decisive, "relax");
  assert.equal(plan.events.find(({ name }) => name === "relax")?.time, seconds);
  assert.equal(plan.end, seconds);
  const flights = plan.events.filter(({ name }) =>
    /^(takeoff|apex|touchdown)/.test(name),
  );
  assert.deepEqual(
    flights.map(({ name }) => name),
    ["takeoff0", "apex0", "touchdown0", "takeoff1", "apex1", "touchdown1"],
  );
  assert.ok(flights.at(-1)!.time < seconds);
  assert.deepEqual(
    plan.contacts.filter(({ end }) => end === 1).map(({ part, support }) => [
      part,
      support,
    ]),
    [
      ["leftFoot", { kind: "prop", subject: "bed" }],
      ["rightFoot", { kind: "prop", subject: "bed" }],
    ],
  );
  assert.deepEqual(plan.interrupts.stand?.[0]?.keep, ["stanceFoot"]);
  assert.equal(
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanApparatus.trampolineBounce({
        ...context,
        params: { ...context.params, seconds: duration / 2 },
      }),
    )?.axis,
    "end",
  );
}
