import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanContactFreedom } from "../../authoring/AutoMovieMotionHumanContactFreedom";
import { prepareLayPreparedLimb } from "../prepared-track-sampling/prepareLayPreparedLimb";
import { ZERO } from "../reference-frames/ZERO";
import { prepareHumanPostureLinkFrame } from "../reference-frames/prepareHumanPostureLinkFrame";
import type { IGripKey } from "./admit-human-driven-grip-keys/IGripKey";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";

/**
 * Admit a fixed grip on the joint-limited pose the evaluator will display.
 *
 * Its material point is fixed in both the prop and wrist. A seed that keeps
 * the effector within its joint limits can still clamp its requested rotation.
 * Compare the displayed point and attitude at every key before publishing the
 * track, using the same prepared reader that evaluates it.
 */
export function admitHumanDrivenGripKeys(props: IDrivenGripKeys): void {
  requireHumanValidation(verifyHumanDrivenGripKeys(props));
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

/** Return every independent point and rotation finding at the displayed keys. */
export function verifyHumanDrivenGripKeys(
  props: IDrivenGripKeys,
  offset?: number,
): IAutoMovieResult<true, IAutoMovieMotionError, null> {
  const { body, track, hand, keys, point, contact, rotation } = props;
  const lay: ReturnType<typeof prepareLayPreparedLimb> = prepareLayPreparedLimb(
    body,
    { ...track, source: 0 },
  );
  const wrist: ReturnType<typeof prepareHumanPostureLinkFrame> =
    prepareHumanPostureLinkFrame(body, hand);
  const errors: IAutoMovieMotionError[] = [];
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
    const shown: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(
      displayed,
    )(contact);
    const nominal: IAutoMovieVector3 =
      AutoMovieEngineRigidTransform.preparePoint(frame)(point);
    const asked: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      frame.rotation,
      rotation,
    );
    const freedom: IAutoMovieMotionContactFreedom | undefined = props.freedoms?.[index];
    const target: IAutoMovieVector3 = freedom === undefined ? nominal :
      AutoMovieMotionHumanContactFreedom.preparePoint(nominal, asked, freedom)(
        shown, displayed.rotation,
      );
    const gap: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(shown, target),
    );
    if (gap > AutoMovieEngineFilmTolerance.SITE)
      errors.push(toHumanMotionError({
        kind: "reach",
        axis: `keys[${index}].contact`,
        value: gap,
        feasible: {
          kind: "range",
          unit: "m",
          minimum: 0,
          maximum: AutoMovieEngineFilmTolerance.SITE,
        },
        reason: `the displayed grip misses its site by ${(gap * 1000).toFixed(1)} mm at ${time} s`,
        fix: "move the base or the path so the fitted wrist can meet the site",
      }, offset === undefined ? undefined : offset + time, shown));
    const expected: IAutoMovieQuaternion = freedom === undefined
      ? asked
      : AutoMovieMotionHumanContactFreedom.prepareRotation(freedom)(
          asked,
          displayed.rotation,
        );
    const degrees: number =
      (AutoMovieEngineQuaternion.angle(displayed.rotation, expected) * 180) /
      Math.PI;
    if (degrees > AutoMovieEngineFilmTolerance.SITE_ATTITUDE)
      errors.push(toHumanMotionError({
        kind: "reach",
        axis: `keys[${index}].rotation`,
        value: degrees,
        feasible: {
          kind: "range",
          unit: "degrees",
          minimum: 0,
          maximum: AutoMovieEngineFilmTolerance.SITE_ATTITUDE,
        },
        reason: `the fitted wrist turns ${degrees.toFixed(1)} degrees away from its grip at ${time} s`,
        fix: "turn the base, the prop key, or the grip site within the wrist's range",
      }, offset === undefined ? undefined : offset + time, shown));
  }
  return errors.length === 0
    ? { success: true, value: true }
    : { success: false, value: null, errors };
}
