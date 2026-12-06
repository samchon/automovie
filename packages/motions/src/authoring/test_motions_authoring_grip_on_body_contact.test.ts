import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import {
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { GripGeometryFixture } from "../../../../tooling/test-runner/src/support/motions/authoring/internal/GripGeometryFixture";

/**
 * A palm gripping a bent opposite forearm seats on the displayed body region.
 *
 * Scenarios:
 *
 * 1. The right hand grasps the inner side of the left forearm, flexed 90
 *    degrees, and keeps its palm at the authored anatomical site through hold.
 * 2. A bar position on a body grip and a hand following its own forearm are refused.
 *
 */
export async function test_motions_authoring_grip_on_body_contact(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, {}).entry.posture;
  const context = motionActionContext(
    body,
    {},
    {
      posture: {
        ...entry,
        joints: { ...entry.joints, leftLowerArm: [90, 0, 0] },
      },
    },
  );
  const phases = GripGeometryFixture.phasesOf(context);
  const target = { type: "site", site: "forearmLeft" } as const;
  const options = {
    phases,
    target,
    side: "right",
    time: "contact",
    release: "release",
  } as const;
  const show = GripGeometryFixture.displayed(
    context,
    AutoMovieMotionHumanGrip.on(context, options),
  );
  const landmark = body.surfaces.regions.forearmLeft;
  const palm = body.surfaces.sockets.palmRight;
  for (const t of [
    phases.time("contact"),
    (phases.time("contact") + phases.time("release")) / 2,
  ]) {
    const bones = show(t);
    const wrist = bones[AutoMovieEngineBoneIndex.rightHand]!;
    const forearm = bones[AutoMovieEngineBoneIndex[landmark.bone]]!;
    const palmPoint = AutoMovieEngineVector3.add(
      wrist.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(wrist.worldRotation, palm.point),
    );
    const contact = AutoMovieEngineVector3.add(
      forearm.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(
        forearm.worldRotation,
        landmark.point,
      ),
    );
    TestValidator.predicate(
      "the palm seats on the other arm's displayed material",
      AutoMovieEngineVector3.distance(palmPoint, contact) <= AutoMovieEngineFilmTolerance.SITE,
    );
  }
  const refused = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanGrip.on(context, { ...options, along: "nearest" }),
  );
  TestValidator.equals(
    "body contact has no bar length",
    refused?.axis,
    "along",
  );
  const own = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanGrip.on(context, { ...options, side: "left" }),
  );
  TestValidator.equals(
    "the reaching arm cannot follow its own forearm",
    own?.axis,
    "target",
  );
}
