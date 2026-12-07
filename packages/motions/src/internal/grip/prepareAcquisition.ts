import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { prepareCloseHumanGrip } from "../grasp-target/prepareCloseHumanGrip";
import { HUMAN_GRIP_CLOSING } from "../grasp/HUMAN_GRIP_CLOSING";
import { prepareHumanGripMaterial } from "../grasp/prepareHumanGripMaterial";
import { prepareSelectiveSetDownGripMeasure } from "../grasp/prepareSelectiveSetDownGripMeasure";
import { humanOutgoingTrackSecond } from "../prepared-track-sampling/humanOutgoingTrackSecond";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import type { IGrasp } from "./IGrasp";
import { acquiredGrip } from "./acquiredGrip";
import { readGripSocket } from "./readGripSocket";

/** Verify the material digits on the wrist the prepared arm displays. */
export function prepareAcquisition<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IOn<Instant>,
  grasp: IGrasp,
  closed: number,
): (part: IAutoMovieMotionHumanPreparedPart) => IGrasp | undefined {
  const { body } = context;
  const hand = `${props.side}Hand` as const;
  const index = AutoMovieEngineBoneIndex[hand];
  const read = body.poseResolution.prepareBones([hand]);
  const assemble = prepareAssembleHumanPosture(body);
  const close = prepareCloseHumanGrip(body, props.side, grasp.kind);
  const digits = props.digits?.close ?? HUMAN_GRIP_CLOSING[grasp.kind];
  const local = AutoMovieEngineRigidTransform.prepareRelative(
    AutoMovieMotionHumanFrame.prepareAt(context, { target: props.target })(
      closed,
    ),
  );
  const rest = readGripSocket(body, props.side);
  const colliders = grasp.colliders ?? [];
  const material = grasp.fixedWrist === true
    ? prepareHumanGripMaterial(body, props.side, colliders)
    : undefined;
  const box =
    grasp.opposedPads === true && colliders[0]?.shape.kind === "box"
      ? colliders[0]
      : undefined;
  const measure =
    box === undefined
      ? undefined
      : prepareSelectiveSetDownGripMeasure(body, props.side);
  return (part) => {
    const posed = prepareHumanBeneath(
      AutoMovieMotionHumanAuthoring.over(context, [part]),
    )(humanOutgoingTrackSecond(closed, props.phases.end));
    const pose = assemble(posed).pose;
    const bone = read.map(pose)[index]!;
    const wrist = { point: bone.worldPosition, rotation: bone.worldRotation };
    let held: IGrasp["fingers"];
    if (box?.shape.kind === "box" && measure !== undefined) {
      const fingers = grasp.fingers ?? {};
      const bones = body.poseResolution.resolveMap({
        ...pose,
        joints: [
          ...pose.joints.filter(({ bone }) => fingers[bone] === undefined),
          ...Object.entries(fingers).map(([bone, angles]) =>
            body.projection.values(
              bone as AutoMovieHumanoidBone,
              angles[0],
              angles[1],
              angles[2],
            ),
          ),
        ],
      });
      const received = measure(bones);
      if (
        !received.selected(box.shape, box.frame) ||
        !received.clear(box.shape, box.frame)
      )
        return undefined;
      held = fingers;
    } else {
      const fingers = close(wrist, colliders);
      const touches = (digit: IAutoMovieMotionHumanGrip.Digit): boolean =>
        (fingers.gaps[digit] ?? Infinity) <= AutoMovieEngineFilmTolerance.SITE;
      if (
        digits.some((digit) =>
          (fingers.gaps[digit] ?? -Infinity) < -AutoMovieEngineFilmTolerance.RIGID,
        )
      )
        return undefined;
      if (digits.includes("Thumb") && !touches("Thumb")) return undefined;
      if (
        digits.some((digit) => digit !== "Thumb") &&
        !digits.some((digit) => digit !== "Thumb" && touches(digit))
      )
        return undefined;
      if (material?.(wrist, fingers.joints) === false) return undefined;
      held = fingers.joints;
    }
    return acquiredGrip(grasp, props.target, local, rest, wrist, held);
  };
}
