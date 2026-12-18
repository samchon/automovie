import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFormationMember,
  IAutoMovieMotionHumanTemplate,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanChain } from "../../../../index";
import { AutoMovieMotionHumanGroup } from "../../../../primitives/human/authoring/group/AutoMovieMotionHumanGroup";
import { HumanPerformanceState } from "../../../performance-state/HumanPerformanceState";
import { humanFixtureBody } from "../../../test/motions/humanFixtureBody";
import { preparedMotion } from "../../../test/motions/preparedMotion";

test("a performance plans a queue once and gives each member's context that member's way", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const frames: readonly IAutoMovieMotionHumanFormationMember[] =
    AutoMovieMotionHumanGroup.queue({
      ensemble: { id: "line", seed: "queue", count: 2, bodies: [body] },
      exit: { x: 0, y: 0, z: 2 },
      time: 1,
    });
  assert.equal(frames[0]!.group, frames[1]!.group);
  const read: Record<string, readonly number[]> = {};
  const look =
    (frame: IAutoMovieMotionHumanFormationMember): IAutoMovieMotionHumanTemplate =>
    (context) => {
      const way = context.prepareGroupWay!(frame.group, frame.subject);
      assert.ok(way.success);
      read[frame.subject] = way.value.samples.map(({ z }) => z);
      return { success: true, value: { ...preparedMotion.of([]), end: 0.5 } };
    };
  new HumanPerformanceState({
    seed: "queue",
    performers: [
      { subject: "line.0", body, at: { x: 0, y: 0, z: 0 }, yaw: 0, proficiency: { type: "level", level: "trained" } },
      { subject: "line.1", body, at: { x: 0, y: 0, z: -1 }, yaw: 0, proficiency: { type: "level", level: "trained" } },
    ],
    composition: {
      type: "parallel",
      parts: [
        AutoMovieMotionHumanChain.subject("line.0").play({ name: "stand", template: look(frames[0]!), params: {} }).node,
        AutoMovieMotionHumanChain.subject("line.1").play({ name: "stand", template: look(frames[1]!), params: {} }).node,
      ],
    },
  });
  assert.deepEqual(read, { "line.0": [0, 2], "line.1": [-1, -1, 0] });
});
