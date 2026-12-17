import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareDirectPostureBones } from "../body-kinematics/prepareDirectPostureBones";
import { prepareHumanContactFreedomHeld } from "../contact-freedom/prepareHumanContactFreedomHeld";
import { prepareHumanContactFreedomPoint } from "../contact-freedom/prepareHumanContactFreedomPoint";
import { requireResolvedContactFreedom } from "../contact-freedom/requireResolvedContactFreedom";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { prepareLayPreparedLimb } from "../prepared-track-sampling/prepareLayPreparedLimb";
import { ZERO } from "../reference-frames/ZERO";
import { prepareHumanPostureLinkFrame } from "../reference-frames/prepareHumanPostureLinkFrame";
import type { IGripKey } from "./admit-human-driven-grip-keys/IGripKey";

/** Return every independent point and rotation finding at the displayed keys. */
export function verifyHumanDrivenGripKeys(
  props: IDrivenGripKeys,
  offset?: number,
  deviation?: (index: number, ratio: number) => void,
): IAutoMovieResult<true, IAutoMovieMotionError, null> {
  const { body, track, hand, keys, point, contact, rotation }: IDrivenGripKeys = props;
  const lay: ReturnType<typeof prepareLayPreparedLimb> = prepareLayPreparedLimb(
    body,
    { ...track, source: 0 },
  );
  const arm: "leftArm" | "rightArm" = hand === "leftHand"
    ? "leftArm"
    : "rightArm";
  const indexOfHand: number = AutoMovieCoreBoneIndex[hand];
  let direct: ReturnType<typeof prepareDirectPostureBones> | undefined;
  let fitted: ReturnType<typeof prepareHumanPostureLinkFrame> | undefined;
  function wrist(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieRigidTransform {
    // The track has written the three arm joints. Only a goal on that arm
    // can replace them. Otherwise project the displayed hand's ancestors,
    // including joint limits, without solving unrelated supports.
    if (posture.limbs[arm] !== undefined) {
      fitted ??= prepareHumanPostureLinkFrame(body, hand);
      return fitted(posture);
    }
    direct ??= prepareDirectPostureBones(body, [hand]);
    return AutoMovieCoreRigidTransform.bone(direct(posture)[indexOfHand]!);
  }
  const errors: IAutoMovieMotionError[] = [];
  const warnings: IAutoMovieMotionError[] = [];
  for (const [index, { time, frame, posture }] of keys.entries()) {
    const input: IAutoMovieMotionFrameSample = {
      transform: frame,
      velocity: ZERO,
      acceleration: ZERO,
      angularVelocity: ZERO,
    };
    const displayed: IAutoMovieRigidTransform = wrist(
      lay(time, [input], posture),
    );
    const shown: IAutoMovieVector3 = AutoMovieCoreRigidTransform.preparePoint(
      displayed,
    )(contact);
    const nominal: IAutoMovieVector3 =
      AutoMovieCoreRigidTransform.preparePoint(frame)(point);
    const asked: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      frame.rotation,
      rotation,
    );
    const freedom: IAutoMovieMotionContactFreedom | undefined = props.freedoms?.[index];
    const admitted: ReturnType<typeof requireResolvedContactFreedom> = requireResolvedContactFreedom(
      freedom,
    );
    if (admitted.warnings !== undefined) warnings.push(...admitted.warnings);
    if (!admitted.success) {
      for (const error of admitted.errors)
        errors.push(toHumanMotionError({
          ...error, axis: `keys[${index}].${error.axis}`, source: error,
        }, offset === undefined ? undefined : offset + time, shown));
      continue;
    }
    const target: IAutoMovieVector3 = freedom === undefined
      ? nominal
      : prepareHumanContactFreedomPoint(nominal, asked, freedom)(
          shown,
          displayed.rotation,
        );
    const gap: number = AutoMovieCoreVector3.length(
      AutoMovieCoreVector3.subtract(shown, target),
    );
    if (gap > AutoMovieCoreFilmTolerance.SITE)
      errors.push(toHumanMotionError({
        kind: "reach",
        axis: `keys[${index}].contact`,
        value: gap,
        feasible: {
          kind: "range",
          unit: "m",
          minimum: 0,
          maximum: AutoMovieCoreFilmTolerance.SITE,
        },
        reason: `the displayed grip misses its site by ${(gap * 1000).toFixed(1)} mm at ${time} s`,
        fix: "move the base or the path so the fitted wrist can meet the site",
      }, offset === undefined ? undefined : offset + time, shown));
    const expected: IAutoMovieQuaternion = freedom === undefined
      ? asked
      : prepareHumanContactFreedomHeld(freedom)(asked, displayed.rotation);
    const degrees: number =
      (AutoMovieCoreQuaternion.angle(displayed.rotation, expected) * 180) /
      Math.PI;
    deviation?.(
      index,
      Math.max(
        gap / AutoMovieCoreFilmTolerance.SITE,
        degrees / AutoMovieCoreFilmTolerance.SITE_ATTITUDE,
      ),
    );
    if (degrees > AutoMovieCoreFilmTolerance.SITE_ATTITUDE)
      errors.push(toHumanMotionError({
        kind: "reach",
        axis: `keys[${index}].rotation`,
        value: degrees,
        feasible: {
          kind: "range",
          unit: "degrees",
          minimum: 0,
          maximum: AutoMovieCoreFilmTolerance.SITE_ATTITUDE,
        },
        reason: `the fitted wrist turns ${degrees.toFixed(1)} degrees away from its grip at ${time} s`,
        fix: "turn the base, the prop key, or the grip site within the wrist's range",
      }, offset === undefined ? undefined : offset + time, shown));
  }
  const notes: Pick<ReturnType<typeof verifyHumanDrivenGripKeys>, "warnings"> = warnings.length === 0
    ? {}
    : { warnings };
  return errors.length === 0
    ? { success: true, value: true, ...notes }
    : { success: false, value: null, errors, ...notes };
}

interface IDrivenGripKeys {
  body: IAutoMovieMotionHumanBody;
  track: IAutoMovieMotionHumanPreparedLimb;
  hand: "leftHand" | "rightHand";
  keys: readonly IGripKey[];
  freedoms?: readonly (IAutoMovieMotionContactFreedom | undefined)[];
  /** The contact point in the prop frame. */
  point: IAutoMovieVector3;
  /** The contact point in the wrist frame. */
  contact: IAutoMovieVector3;
  /** The wrist attitude in the prop frame. */
  rotation: IAutoMovieQuaternion;
}
