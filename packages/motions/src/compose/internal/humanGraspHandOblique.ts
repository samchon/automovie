import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";
import type { IHumanGraspFrame } from "./HumanGrasp";
import { prepareHumanGraspHand } from "./prepareHumanGraspHand";

/*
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
  const rest: IAutoMovieResolvedBones = poseBones(body, {
    skeleton: body.skeleton.id,
    root: null,
    joints: [],
  });
  const hand: IAutoMovieResolvedBone =
    rest[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
  const unturn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    hand.worldRotation,
  );
  function local(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      unturn,
      AutoMovieEngineVector3.subtract(
        rest[AutoMovieEngineBoneIndex[bone]]!.worldPosition,
        hand.worldPosition,
      ),
    );
  }
  const grip: IAutoMovieMotionHumanHand.IFrame = HumanHand.offset(
    body,
    side,
    "grip",
    "flat",
  );
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    grip.normal,
  );
  function onPalm(direction: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.addScaled(
        direction,
        normal,
        -AutoMovieEngineVector3.dot(direction, normal),
      ),
    );
  }
  // The wrist joint is the hand bone's origin.
  const hypothenar: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    local(`${side}LittleProximal`),
    0.5,
  );
  const web: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
    local(`${side}ThumbProximal`),
    local(`${side}IndexProximal`),
    0.5,
  );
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
  // How nearly a grasp tilted by `tilt` lays the reference's wrapped axis
  // along the line, read in the hand's own frame.
  const laid: (
    target: IHumanGraspFrame,
    tilt?: number,
  ) => IAutoMovieMotionHumanHand.IWrist = prepareHumanGraspHand(body, side);
  function along(tilt: number): number {
    const wrist: IAutoMovieMotionHumanHand.IWrist = laid(REFERENCE, tilt);
    const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(
        AutoMovieEngineQuaternion.multiply(wrist.rotation, hand.worldRotation),
      ),
      REFERENCE.axis,
    );
    return Math.abs(AutoMovieEngineVector3.dot(onPalm(axis), line));
  }
  return along(angle) >= along(-angle) ? angle : -angle;
}

/*
 * A reference grasp target, any frame serving: `HumanGraspHand.oblique` reads
 * on it which sign of tilt lays a wrapped axis along the palm's diagonal.
 */
const REFERENCE: IHumanGraspFrame = {
  point: { x: 0, y: 0, z: 0 },
  approach: { x: 0, y: 0, z: 1 },
  axis: { x: 1, y: 0, z: 0 },
  width: 0,
};
