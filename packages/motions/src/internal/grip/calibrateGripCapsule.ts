import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { prepareCloseHumanGrip } from "../grasp-target/prepareCloseHumanGrip";
import type { IHumanGripChoiceChosen } from "../grasp/IHumanGripChoiceChosen";
import type { IHumanGripChoiceProps } from "../grasp/IHumanGripChoiceProps";
import { atGripPoint } from "../grasp/atGripPoint";
import { motionHumanGripChoice } from "../grasp/motionHumanGripChoice";
import { preparePickUpDigitTrajectory } from "../pickup/preparePickUpDigitTrajectory";
import { readPrehensionAperture } from "../prehension/readPrehensionAperture";
import type { ICalibratedGrip } from "./ICalibratedGrip";

/**
 * Take a rigid capsule on the calibrated closing key when the nominal digits
 * embed. The pickup calibration seats the thumb and index against the actual
 * capsule, with the wider candidate used only to give those digits room.
 */
export function calibrateGripCapsule(
  context: IAutoMovieMotionHumanActionContext,
  reader: IAutoMovieMotionHumanPropReader,
  affordance: IAutoMovieAffordance,
  shift: number,
  options: IHumanGripChoiceProps,
  nominal: IHumanGripChoiceChosen,
  closure: IAutoMovieMotionHumanGrip.ICloseResult,
  close: ReturnType<typeof prepareCloseHumanGrip>,
): ICalibratedGrip | undefined {
  const collider = nominal.colliders[0];
  if (
    nominal.grip !== "power" ||
    options.use !== undefined ||
    nominal.colliders.length !== 1 ||
    collider?.shape.kind !== "capsule" ||
    Math.abs(nominal.aperture - 2 * collider.shape.radius) >= 1e-8 ||
    !Object.values(closure.gaps).some((gap): boolean => gap !== undefined && gap < -0.001)
  )
    return undefined;
  // The pickup grasp plan uses the same 6 mm increase for the candidate wrist
  // while measuring the original collider.
  const chosen: IHumanGripChoiceChosen = motionHumanGripChoice(
    atGripPoint(context, reader, affordance, shift, nominal.aperture + 0.006),
    options,
  );
  const held: IAutoMovieMotionHumanGrip.ICloseResult = close(
    chosen.wrist,
    nominal.colliders,
  );
  const joints: IAutoMovieMotionHumanPosture["joints"] | undefined =
    preparePickUpDigitTrajectory(context.body, options.side, collider).close(
      chosen.wrist,
      held.joints,
      readPrehensionAperture(nominal.aperture),
    );
  return joints === undefined
    ? undefined
    : {
        chosen: { ...chosen, aperture: nominal.aperture },
        closure: { joints, gaps: {} },
      };
}
