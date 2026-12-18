import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFormationTrajectory,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionSpacingAvoiding,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { half as humanCrowdHalf } from "../../../gait-admission/human-crowd/half";
import { humanFixtureBody } from "../../../test/motions/humanFixtureBody";
import { planAvoidingGroup } from "./planAvoidingGroup";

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

function avoiding(
  members: IAutoMovieMotionSpacingAvoiding["members"],
  together?: IAutoMovieMotionSpacingAvoiding["together"],
): IAutoMovieMotionSpacingAvoiding {
  return {
    type: "avoiding",
    members,
    pace: { gait: "walk", seed: "crowd" },
    start: 1,
    end: 7,
    ...(together === undefined ? {} : { together }),
  };
}

test("two people who walk at each other pass apart and reach their goals", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const planned = planAvoidingGroup(
    avoiding([
      { subject: "a", goals: [{ x: 0, y: 0, z: 4 }] },
      { subject: "b", goals: [{ x: 0.1, y: 0, z: 0 }] },
    ]),
    performers(body, [["a", 0, 0], ["b", 0.1, 4]]),
  );
  assert.ok(planned.success);
  const a: IAutoMovieMotionHumanFormationTrajectory = planned.value.get("a")!;
  const b: IAutoMovieMotionHumanFormationTrajectory = planned.value.get("b")!;
  assert.deepEqual([a.samples[0]!.time, a.samples.at(-1)!.time], [1, 7]);
  assert.deepEqual([a.samples[0]!.x, a.samples[0]!.z], [0, 0], "from where a stands");
  const reach: number = humanCrowdHalf(performers(body, [["a", 0, 0]])("a")!);
  // Both arrive within their disc of their goals.
  assert.ok(Math.hypot(a.samples.at(-1)!.x, a.samples.at(-1)!.z - 4) <= reach);
  assert.ok(Math.hypot(b.samples.at(-1)!.x - 0.1, b.samples.at(-1)!.z) <= reach);
  // At each shared knot their discs stay apart.
  a.samples.forEach((s, k): void => {
    const o = b.samples[k]!;
    assert.equal(o.time, s.time);
    assert.ok(Math.hypot(s.x - o.x, s.z - o.z) >= 2 * reach - 1e-3, `apart at ${s.time} s`);
  });
});

test("members who go together keep their offsets in world axes", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const planned = planAvoidingGroup(
    avoiding(
      [
        { subject: "a", goals: [{ x: 0, y: 0, z: 5 }] },
        { subject: "b", goals: [{ x: 9, y: 0, z: 9 }] },
      ],
      [["a", "b"]],
    ),
    performers(body, [["a", 0, 0], ["b", 0.8, 0]]),
  );
  assert.ok(planned.success);
  const a = planned.value.get("a")!.samples;
  const b = planned.value.get("b")!.samples;
  a.forEach((s, k): void => {
    assert.ok(Math.abs(b[k]!.x - s.x - 0.8) < 1e-9);
    assert.ok(Math.abs(b[k]!.z - s.z) < 1e-9);
  });
  assert.ok(a.at(-1)!.z > 3, "the set follows its first member's goal");
});

test("a set of one, or a window that does not run forward, is refused", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const read = performers(body, [["a", 0, 0], ["b", 2, 0]]);
  const members: IAutoMovieMotionSpacingAvoiding["members"] = [
    { subject: "a", goals: [{ x: 0, y: 0, z: 3 }] },
    { subject: "b", goals: [{ x: 2, y: 0, z: 3 }] },
  ];
  const single = planAvoidingGroup(avoiding(members, [["a"]]), read);
  assert.ok(!single.success);
  assert.match(single.errors[0]!.reason, /two or more/);
  const backward = planAvoidingGroup({ ...avoiding(members), end: 1 }, read);
  assert.ok(!backward.success);
  assert.match(backward.errors[0]!.reason, /ends after it starts/);
});
