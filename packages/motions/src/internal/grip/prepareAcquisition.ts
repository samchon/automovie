import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { extendHumanAuthoringContext } from "../part-composition/extendHumanAuthoringContext";
import { prepareReferenceFrameAt } from "../reference-frames/prepareReferenceFrameAt";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { prepareCloseHumanGrip } from "../grasp-target/prepareCloseHumanGrip";
import { HUMAN_GRIP_CLOSING } from "../grasp/HUMAN_GRIP_CLOSING";
import type { ISelectiveSetDownGripMeasure } from "../grasp/ISelectiveSetDownGripMeasure";
import { mapHumanGripGeometryFinding } from "../grasp/mapHumanGripGeometryFinding";
import { prepareHumanGripMaterial } from "../grasp/prepareHumanGripMaterial";
import { prepareSelectiveSetDownGripMeasure } from "../grasp/prepareSelectiveSetDownGripMeasure";
import { humanOutgoingTrackSecond } from "../prepared-track-sampling/humanOutgoingTrackSecond";
import { prepareHumanBeneathObservation } from "../reference-frames/prepareHumanBeneathObservation";
import type { IGrasp } from "./IGrasp";
import { acquiredGrip } from "./acquiredGrip";
import { readGripSocket } from "./readGripSocket";

/** Bind one closure frame across candidate wrists and the pinned retry. */
export function prepareAcquisition<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IOn<Instant> & { target: IAutoMovieMotionFrameTargetSite },
  closed: number,
): IAutoMovieResult<IAcquisitionFrame, IAutoMovieMotionError, null> {
  const { body } = context;
  const hand = `${props.side}Hand` as const;
  const index = AutoMovieCoreBoneIndex[hand];
  const read = body.poseResolution.prepareBones([hand]);
  const assemble = prepareAssembleHumanPosture(body);
  const target: ReturnType<ReturnType<typeof prepareReferenceFrameAt>> =
    prepareReferenceFrameAt(context, { target: props.target })(
      closed,
    );
  if (!target.success) return target;
  const local: ReturnType<typeof AutoMovieCoreRigidTransform.prepareRelative> =
    AutoMovieCoreRigidTransform.prepareRelative(target.value);
  const rest = readGripSocket(body, props.side);
  const second: number = humanOutgoingTrackSecond(closed, props.phases.end);
  let measure: ReturnType<typeof prepareSelectiveSetDownGripMeasure> | undefined;
  let kind: IGrasp["kind"] | undefined;
  let close: ReturnType<typeof prepareCloseHumanGrip> | undefined;
  return { ...target, value: { local, rest, verify } };

  function verify(
    grasp: IGrasp,
    part: IAutoMovieMotionHumanPreparedPart,
  ): IAutoMovieResult<IAcquisition, IAutoMovieMotionError, null> {
    const colliders: NonNullable<IGrasp["colliders"]> = grasp.colliders ?? [];
    const box = grasp.opposedPads === true ? colliders[0] : undefined;
    const posed: ReturnType<ReturnType<typeof prepareHumanBeneathObservation>> = prepareHumanBeneathObservation(
      extendHumanAuthoringContext(context, [part]),
    )(second);
    if (!posed.success) return posed;
    const pose: ReturnType<typeof assemble>["pose"] = assemble(
      posed.value,
    ).pose;
    const bone = read.map(pose)[index]!;
    const wrist = { point: bone.worldPosition, rotation: bone.worldRotation };
    let held: IGrasp["fingers"];
    const warnings: IAutoMovieMotionError[] = [...(posed.warnings ?? [])];
    if (box?.shape.kind === "box") {
      measure ??= prepareSelectiveSetDownGripMeasure(body, props.side);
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
      const contact: ReturnType<ISelectiveSetDownGripMeasure["selected"]> = received.selected(
        box.shape,
        box.frame,
      );
      for (const source of contact.warnings ?? [])
        warnings.push(mapHumanGripGeometryFinding(source, context.offset + closed, context.subject));
      if (!contact.success)
        return { success: false, value: null, errors: contact.errors.map((
          source: (typeof contact.errors)[number],
        ): IAutoMovieMotionError => mapHumanGripGeometryFinding(source, context.offset + closed, context.subject)), warnings };
      if (!contact.value || !received.clear(box.shape, box.frame))
        return { success: true, value: { posture: posed.value }, warnings };
      held = fingers;
    } else {
      if (close === undefined || kind !== grasp.kind) {
        kind = grasp.kind;
        close = prepareCloseHumanGrip(body, props.side, kind);
      }
      const digits = props.digits?.close ?? HUMAN_GRIP_CLOSING[grasp.kind];
      const fingers = close(wrist, colliders);
      const touches = (digit: IAutoMovieMotionHumanGrip.Digit): boolean =>
        (fingers.gaps[digit] ?? Infinity) <= AutoMovieCoreFilmTolerance.SITE;
      if (
        digits.some((digit) =>
          (fingers.gaps[digit] ?? -Infinity) < -AutoMovieCoreFilmTolerance.RIGID,
        )
      )
        return { success: true, value: { posture: posed.value }, warnings };
      if (digits.includes("Thumb") && !touches("Thumb"))
        return { success: true, value: { posture: posed.value }, warnings };
      if (
        digits.some((digit) => digit !== "Thumb") &&
        !digits.some((digit) => digit !== "Thumb" && touches(digit))
      )
        return { success: true, value: { posture: posed.value }, warnings };
      if (grasp.fixedWrist === true &&
        !prepareHumanGripMaterial(body, props.side, colliders)(wrist, fingers.joints))
        return { success: true, value: { posture: posed.value }, warnings };
      held = fingers.joints;
    }
    return {
      success: true,
      value: {
        posture: posed.value,
        grasp: acquiredGrip(grasp, props.target, local, rest, wrist, held),
      },
      warnings,
    };
  }
}

interface IAcquisition {
  posture: IAutoMovieMotionHumanPosture;
  grasp?: IGrasp;
}

interface IAcquisitionFrame {
  local: ReturnType<typeof AutoMovieCoreRigidTransform.prepareRelative>;
  rest: ReturnType<typeof readGripSocket>;
  verify: (grasp: IGrasp, part: IAutoMovieMotionHumanPreparedPart) =>
    IAutoMovieResult<IAcquisition, IAutoMovieMotionError, null>;
}
