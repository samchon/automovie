import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { GripGeometryFixture } from "../../../../tooling/test-runner/src/support/motions/authoring/internal/GripGeometryFixture";

/**
 * A grip fits the actual point along a rail and writes only the selected digits.
 *
 * Scenarios:
 *
 * 1. A right hand grips the nearest point on a horizontal rail at contact.
 *    Its projected socket is under the entry shoulder, and its distal
 *    phalanges stay near the bar's axis through the hold.
 * 2. A thumb and index grip writes no tracks or hold angles for the three
 *    other fingers. A duplicated selection refuses on digits.close.
 * 3. A share beyond the ends of the same rail refuses on along.
 *
 */
export async function test_motions_authoring_grip_on_rail_digits(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const rail = GripGeometryFixture.stockRail();
  const context = motionActionContext(body, {}, { props: [rail] });
  const phases = GripGeometryFixture.phasesOf(context);
  const options = {
    phases,
    target: GripGeometryFixture.BAR,
    side: "right",
    time: "contact",
  } as const;
  const contact: number = phases.time("contact");
  const nearest = AutoMovieMotionHumanGrip.on(context, {
    ...options,
    along: "nearest",
    take: false,
  });
  const show = GripGeometryFixture.displayed(context, nearest);
  const shoulder: IAutoMovieVector3 = body.poseResolution.resolveMap(
    context.entry.pose,
  )[
    AutoMovieEngineBoneIndex.rightUpperArm
  ]!.worldPosition;
  const site = AutoMovieMotionHumanFrame.prepareAt(context, { target: GripGeometryFixture.BAR })(
    0,
  );
  const affordance = rail.affordances![0]!;
  const expected: number = site.position.x + Math.max(
    -affordance.length! / 2,
    Math.min(affordance.length! / 2, shoulder.x - site.position.x),
  );
  const wrist = show(contact)[AutoMovieEngineBoneIndex.rightHand]!;
  const socket = AutoMovieEngineVector3.add(
    wrist.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(
      wrist.worldRotation,
      body.surfaces.sockets.gripRight.point,
    ),
  );
  TestValidator.predicate(
    "the grip projects to the entry shoulder on the rail",
    Math.abs(socket.x - expected) <= body.measure.handBreadth / 3,
  );
  const held = show((contact + phases.time("release")) / 2);
  for (const bone of [
    "rightIndexDistal",
    "rightMiddleDistal",
    "rightRingDistal",
  ] as const) {
    const digit: IAutoMovieVector3 = held[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
    TestValidator.predicate(
      `${bone} stays wrapped around the rail`,
      Math.hypot(digit.y - site.position.y, digit.z - site.position.z) <=
        affordance.aperture! / 2 + body.measure.handBreadth / 4,
    );
  }

  const selected = AutoMovieMotionHumanGrip.on(context, {
    ...options,
    along: "nearest",
    digits: { close: ["Thumb", "Index"] },
  });
  TestValidator.predicate(
    "only the assigned fingers get joint tracks and custody angles",
    selected.tracks.some((track) => track.type === "joint" && track.bone.startsWith("rightThumb")) &&
      selected.tracks.filter((track) => track.type === "joint" && track.bone.startsWith("right"))
        .every((track) => track.type === "joint" && /^right(?:Thumb|Index)/.test(track.bone)) &&
      Object.keys(selected.holds[0]!.fingers ?? {}).every((bone) => /^right(?:Thumb|Index)/.test(bone)),
  );
  const duplicate = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanGrip.on(context, {
      ...options,
      digits: { close: ["Index", "Index"] },
    }),
  );
  TestValidator.equals(
    "duplicates are rejected",
    duplicate?.axis,
    "digits.close",
  );
  const outside = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanGrip.on(context, { ...options, along: 1.001 }),
  );
  TestValidator.equals("the share ends at 1", outside?.axis, "along");
}
