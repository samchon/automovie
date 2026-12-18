import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFormationTrajectory,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionSpacingAdvancing,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../../../test/motions/humanFixtureBody";
import { planAdvancingGroup } from "./planAdvancingGroup";
import { prepareGroupDesiredSpeed } from "./prepareGroupDesiredSpeed";

function performers(
  body: IAutoMovieMotionHumanBody,
  places: readonly [string, number, number][],
): (subject: string) => IAutoMovieMotionHumanPerformer | undefined {
  const cast: Map<string, IAutoMovieMotionHumanPerformer> = new Map(
    places.map(([subject, x, z]): [string, IAutoMovieMotionHumanPerformer] => [
      subject,
      {
        subject,
        body,
        at: { x, y: 0, z },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
    ]),
  );
  return (subject: string) => cast.get(subject);
}

test("a line steps up: the head leaves at the start, each follower once the one ahead has walked and waited", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const spacing: IAutoMovieMotionSpacingAdvancing = {
    type: "advancing",
    members: [{ subject: "a" }, { subject: "b" }, { subject: "c" }],
    exit: { x: 0, y: 0, z: 2 },
    pace: { gait: "walk", seed: "queue" },
    start: 1,
    delay: 0.5,
  };
  const read = performers(body, [["a", 0, 0], ["b", 0, -1], ["c", 0, -2.5]]);
  const planned = planAdvancingGroup(spacing, read);
  assert.ok(planned.success);
  const speed: number = prepareGroupDesiredSpeed(spacing.pace)(read("a")!);
  // Without a spread every member wants the gait's speed at their own hip height.
  assert.ok(nclose(speed, Math.sqrt(0.25 * 9.80665 * body.measure.hipHeight), 1e-12));
  const way = (subject: string): IAutoMovieMotionHumanFormationTrajectory =>
    planned.value.get(subject)!;
  const head = way("a").samples;
  assert.equal(head.length, 2);
  assert.deepEqual([head[0]!.time, head[0]!.z, head[0]!.heading], [1, 0, 0]);
  assert.ok(nclose(head[1]!.time, 1 + 2 / speed, 1e-12));
  assert.equal(head[1]!.z, 2);
  const second = way("b").samples;
  const leaves: number = 1 + 2 / speed + 0.5;
  assert.deepEqual(second.map(({ z }) => z), [-1, -1, 0]);
  assert.equal(second[0]!.time, 1);
  assert.ok(nclose(second[1]!.time, leaves, 1e-12));
  assert.ok(nclose(second[2]!.time, leaves + 1 / speed, 1e-12));
  const third = way("c").samples;
  assert.deepEqual(third.map(({ z }) => z), [-2.5, -2.5, -1]);
  assert.ok(nclose(third[1]!.time, leaves + 1 / speed + 0.5, 1e-12));
  assert.ok(nclose(third[2]!.time, leaves + 1 / speed + 0.5 + 1.5 / speed, 1e-12));
});

test("a line refuses a member off the line from the head to the exit", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const planned = planAdvancingGroup(
    {
      type: "advancing",
      members: [{ subject: "a" }, { subject: "b" }],
      exit: { x: 0, y: 0, z: 2 },
      pace: { gait: "walk", seed: "queue" },
      start: 0,
    },
    performers(body, [["a", 0, 0], ["b", 0.3, -1]]),
  );
  assert.equal(planned.success, false);
  assert.match(JSON.stringify(planned), /on the line from the head to the exit/);
});

test("a line refuses neighbours closer than their shoulders", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const planned = planAdvancingGroup(
    {
      type: "advancing",
      members: [{ subject: "a" }, { subject: "b" }],
      exit: { x: 0, y: 0, z: 2 },
      pace: { gait: "walk", seed: "queue" },
      start: 0,
    },
    performers(body, [["a", 0, 0], ["b", 0, -0.1]]),
  );
  assert.equal(planned.success, false);
  assert.match(JSON.stringify(planned), /summed shoulder half breadths/);
});
