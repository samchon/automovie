import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanGraspHand } from "../grasp-target/prepareHumanGraspHand";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import type { IHumanGraspFrame } from "./IHumanGraspFrame";

/**
 * The tilt about the approach that lays a wrapped part along the power
 * grip's own diagonal across the palm, degrees, signed as `prepare` takes
 * it. In a power grip the handle lies obliquely across the palm, clamped by
 * the hypothenar eminence on the ulnar side and buttressed by the thenar on
 * the radial side, toward the web between the thumb and the index finger
 * (Napier 1956, J Bone Joint Surg 38-B:902; Young 2003, J Anat 202:165).
 * Neither gives an angle, so it is read from the body's own hand: the
 * hypothenar's centre over the fifth metacarpal, midway from the wrist joint
 * to the little finger's knuckle, and the web midway between the thumb's and
 * the index finger's knuckles, the line between them laid on the palm's
 * plane. The tilt carries the grip's forward, along which an untilted grasp
 * lays the wrapped axis, onto that line, its sign the one whose tilted grasp
 * lays a wrapped axis along the line on this hand.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Returns: The tilt, degrees.
 */
export function humanGraspHandOblique(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): number {
  const rest: IAutoMovieResolvedBones = preparePoseBones(body)({
    skeleton: body.skeleton.id,
    root: null,
    joints: [],
  });
  const { hand: wrist, little, thumb, index }: IHandBones =
    side === "left" ? LEFT : RIGHT;
  const hand: IAutoMovieResolvedBone = rest[wrist]!;
  const unturn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    hand.worldRotation,
  );
  function local(bone: number): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      unturn,
      AutoMovieEngineVector3.subtract(
        rest[bone]!.worldPosition,
        hand.worldPosition,
      ),
    );
  }
  const grip: IAutoMovieMotionHumanHand.IFrame = humanHandPrepareOffset(
    body,
    side,
    "grip",
    "flat",
  )();
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    grip.normal,
  );
  const onPalm: (direction: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareOnPalm(normal);
  // The wrist joint is the hand bone's origin.
  const hypothenar: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    local(little),
    0.5,
  );
  const web: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    local(thumb),
    local(index),
  )(0.5);
  const line: IAutoMovieVector3 = onPalm(
    AutoMovieEngineVector3.subtract(web, hypothenar),
  );
  const angle: number =
    (Math.acos(
      Math.min(
        1,
        Math.abs(AutoMovieEngineVector3.dot(line, onPalm(grip.forward))),
      ),
    ) *
      180) /
    Math.PI;
  const along: (tilt: number) => number = prepareAlong(
    prepareHumanGraspHand(body, side),
    hand.worldRotation,
    onPalm,
    line,
  );
  return along(angle) >= along(-angle) ? angle : -angle;
}

/**
 * A direction laid on the palm's plane, unit.
 */
function prepareOnPalm(
  normal: IAutoMovieVector3,
): (direction: IAutoMovieVector3) => IAutoMovieVector3 {
  return (direction: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.addScaled(
        direction,
        normal,
        -AutoMovieEngineVector3.dot(direction, normal),
      ),
    );
}

/**
 * How nearly a grasp tilted by an angle, degrees, lays the reference's wrapped
 * axis along a line of the palm, read in the hand's own frame.
 */
function prepareAlong(
  laid: (
    target: IHumanGraspFrame,
    tilt?: number,
  ) => IAutoMovieMotionHumanHand.IWrist,
  rest: IAutoMovieQuaternion,
  onPalm: (direction: IAutoMovieVector3) => IAutoMovieVector3,
  line: IAutoMovieVector3,
): (tilt: number) => number {
  return (tilt: number): number => {
    const wrist: IAutoMovieMotionHumanHand.IWrist = laid(REFERENCE, tilt);
    const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(
        AutoMovieEngineQuaternion.multiply(wrist.rotation, rest),
      ),
      REFERENCE.axis,
    );
    return Math.abs(AutoMovieEngineVector3.dot(onPalm(axis), line));
  };
}

/**
 * The bones of a hand the diagonal is read from, by index.
 */
interface IHandBones {
  hand: number;
  little: number;
  thumb: number;
  index: number;
}

const LEFT: Readonly<IHandBones> = {
  hand: AutoMovieEngineBoneIndex.leftHand,
  little: AutoMovieEngineBoneIndex.leftLittleProximal,
  thumb: AutoMovieEngineBoneIndex.leftThumbProximal,
  index: AutoMovieEngineBoneIndex.leftIndexProximal,
};

const RIGHT: Readonly<IHandBones> = {
  hand: AutoMovieEngineBoneIndex.rightHand,
  little: AutoMovieEngineBoneIndex.rightLittleProximal,
  thumb: AutoMovieEngineBoneIndex.rightThumbProximal,
  index: AutoMovieEngineBoneIndex.rightIndexProximal,
};

/**
 * A reference grasp target, any frame serving: `HumanGraspHand.oblique` reads
 * on it which sign of tilt lays a wrapped axis along the palm's diagonal.
 */
const REFERENCE: IHumanGraspFrame = {
  point: { x: 0, y: 0, z: 0 },
  approach: { x: 0, y: 0, z: 1 },
  axis: { x: 1, y: 0, z: 0 },
  width: 0,
};
