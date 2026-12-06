import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieMotionHumanGrip } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { pickUpBottle } from "../../../../tooling/test-runner/src/support/motions/pickUpBottle";
import { GripGeometryFixture } from "../../../../tooling/test-runner/src/support/motions/authoring/internal/GripGeometryFixture";

/**
 * A round capsule uses its closure fit on the actual shaft throughout hold.
 *
 * Scenarios:
 *
 * 1. The hand closes around a 70 mm bottle placed at 85 percent of arm
 *    reach. The index distal joint lies one finger thickness from the core.
 * 2. The held pose's thumb and index angles are recorded for custody.
 *
 */
export async function test_motions_authoring_grip_on_capsule(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const entered = motionActionContext(body, {});
  const shoulder: IAutoMovieVector3 = body.poseResolution.resolveMap(
    entered.entry.pose,
  )[
    AutoMovieEngineBoneIndex.rightUpperArm
  ]!.worldPosition;
  const radius: number = 0.035;
  const { bottle, collider } = pickUpBottle(
    body,
    shoulder,
    radius,
    "bottle",
    "handle",
  );
  const context = motionActionContext(body, {}, { props: [bottle] });
  const phases = GripGeometryFixture.phasesOf(context);
  const grip = AutoMovieMotionHumanGrip.on(context, {
    phases,
    side: "right",
    target: { type: "site", entity: "bottle", site: "handle" },
    time: "contact",
  });
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    bottle.frame.position,
    collider.transform.position,
  );
  const display = GripGeometryFixture.displayed(context, grip);
  for (const time of [phases.time("contact"), phases.time("release")]) {
    const p: IAutoMovieVector3 = display(time)[
      AutoMovieEngineBoneIndex.rightIndexDistal
    ]!.worldPosition;
    TestValidator.predicate(
      "the index closes around the capsule's material",
      Math.hypot(p.x - centre.x, Math.max(0, Math.abs(p.y - centre.y) - collider.halfLength), p.z - centre.z)
        <= radius + body.measure.handBreadth / 4,
    );
  }
  const fingers = grip.holds[0]!.fingers;
  TestValidator.predicate(
    "custody keeps the closing index and thumb angles",
    fingers?.rightIndexDistal !== undefined && fingers.rightThumbDistal !== undefined,
  );
}
