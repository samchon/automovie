import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { requireArchetypeFixture } from "../test/requireArchetypeFixture";
import type { IWindmillSportBallThrow } from "./prepare-windmill-sport-ball-throw/IWindmillSportBallThrow";
import { prepareWindmillSportBallThrow } from "./prepareWindmillSportBallThrow";

test("a windmill pitch retains the planted stride but withholds the release when elevation or direction fails", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const model: NonNullable<
    Extract<ReturnType<typeof AutoMovieArchetypeSphericalBall.create>, { success: true }>["value"]
  > = requireArchetypeFixture(AutoMovieArchetypeSphericalBall.create({ id: "ball", kind: "tennis" }));
  const ball: IAutoMovieMotionHumanProp = {
    subject: "ball",
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
    shapes: model.shapes(),
    body: model.body,
  };
  function enter(target: IAutoMovieVector3, stride: number): IAutoMovieMotionHumanActionContext<IWindmillSportBallThrow> {
    return motionActionContext<IWindmillSportBallThrow>(body, { side: "right", ball: "ball", stride, target }, {
      seed: "windmill",
      holds: { right: "ball" },
      carried: { right: { position: { x: 0, y: 0, z: 0.04 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      props: [ball],
    });
  }
  function pitch(target: IAutoMovieVector3, stride: number = 0.28): ReturnType<typeof prepareWindmillSportBallThrow> {
    return prepareWindmillSportBallThrow(enter(target, stride));
  }
  // A two-degree pitch gains less than 0.18 m in five metres before
  // gravity. A target at twice the standing height cannot be reached.
  const refused: ReturnType<typeof pitch> = pitch({ x: 0, y: 2 * body.measure.stature, z: 5 });
  assert.ok(!refused.success && refused.value !== null);
  assert.equal(readMotionFinding(refused).axis, "aim.elevation");
  assert.equal(refused.value.launches.length, 0);
  assert.equal(refused.value.decisive, undefined);
  assert.deepEqual(refused.value.interrupts, {});
  assert.ok(refused.value.contacts.some((contact: IAutoMovieMotionHumanPreparedContact): boolean =>
    contact.kind === "plant" && contact.part === "leftFoot",
  ));

  const accepted: IAutoMovieMotionHumanPrepared = requireMotionValue(pitch({ x: 0, y: 0.15, z: 5 }));
  assert.equal(accepted.decisive, "release");
  assert.equal(accepted.interrupts.any?.[0]?.window.start, "release");
  assert.equal(accepted.launches.length, 1);
  assert.equal(accepted.launches[0]!.prop, "ball");
  assert.ok(accepted.launches[0]!.velocity.z > 0);

  // A stride shorter than the release's lead admits an aim past the stride
  // but behind the ball's release, whose flight runs backward: the check
  // withdraws the launch and keeps the planted stride. Both are read in the
  // entered pelvis's floor frame, where the pitch weighs the aim against the
  // stride.
  const stride: number = 0.1;
  const ahead: IAutoMovieVector3 = { x: 0, y: 0.15, z: 5 };
  const { root, yaw }: IAutoMovieMotionHumanActionContext["entry"]["posture"] = enter(ahead, stride).entry.posture;
  const floor: IAutoMovieMotionHumanFrame.IFloor = AutoMovieMotionHumanFrame.floor(root, yaw);
  const release: IAutoMovieVector3 = floor.local(requireMotionValue(pitch(ahead, stride)).launches[0]!.point);
  assert.ok(release.z > stride, "the ball leaves ahead of the stride");
  const backward: ReturnType<typeof pitch> = pitch(floor.point({ ...floor.local(ahead), z: (stride + release.z) / 2 }), stride);
  assert.ok(!backward.success && backward.value !== null);
  const finding: ReturnType<typeof readMotionFinding> = readMotionFinding(backward);
  assert.deepEqual([finding.axis, finding.reason], ["target", "the aimed flight must travel forward from the ball's release"]);
  assert.equal(backward.value.launches.length, 0);
  assert.equal(backward.value.decisive, undefined);
  assert.ok(backward.value.contacts.some((contact: IAutoMovieMotionHumanPreparedContact): boolean =>
    contact.kind === "plant" && contact.part === "leftFoot",
  ));
});
