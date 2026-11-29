import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";
import type { HumanGrasp } from "./HumanGrasp";
import { HumanGraspReach } from "./HumanGraspReach";

/*
 * The wrist goal that lays a hand's grip socket on a grasp target: the grip
 * frame aligned with the target's approach and wrapped axis, tilted about the
 * approach, and the palm laid half the grasped width back from the grip point,
 * so a thick part is not entered.
 */
export namespace HumanGraspHand {
  /*
   * Prepare a body's hand geometry for wrist goals on changing targets.
   * Parameter body: The body.
   * Parameter side: The hand.
   * Returns: The wrist goal, world metres and rest-relative rotation, for a
   * target and a tilt in degrees (0 when absent).
   */
  export function prepare(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (
    target: HumanGrasp.IFrame,
    tilt?: number,
  ) => IAutoMovieMotionHumanHand.IWrist {
    const fixed: IHand = geometry(body, side);
    return (
      target: HumanGrasp.IFrame,
      tilt: number = 0,
    ): IAutoMovieMotionHumanHand.IWrist => {
      const turn: IAutoMovieQuaternion = fixed.align({
        normal: target.approach,
        forward: target.axis,
      });
      const rotation: IAutoMovieQuaternion = tilted(
        AutoMovieEngineQuaternion.fromAxisAngle(target.approach, tilt),
        turn,
      );
      return placed(fixed.palm, near(target), rotation);
    };
  }

  /*
   * Prepare a body's hand and one authored target for wrist goals at turns
   * about the target's wrapped axis and tilts about its approach.
   * Parameter body: The body.
   * Parameter side: The hand.
   * Parameter authored: The authored target, fixed through the search.
   * Returns: The wrist goal for a turn and a tilt, degrees; the same as
   * `prepare` on the target turned by `HumanGraspReach.around`.
   */
  export function turns(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    authored: HumanGrasp.IFrame,
  ): (turn: number, tilt: number) => IAutoMovieMotionHumanHand.IWrist {
    const fixed: IHand = geometry(body, side);
    let previous: ITurnsPrevious | undefined;
    return (turn: number, tilt: number): IAutoMovieMotionHumanHand.IWrist => {
      if (previous === undefined || !Object.is(previous.turn, turn)) {
        const target: HumanGrasp.IFrame = HumanGraspReach.around(
          authored,
          turn,
        );
        const alignment: IAutoMovieQuaternion = fixed.align({
          normal: target.approach,
          forward: target.axis,
        });
        previous = {
          turn,
          alignment,
          tilt: AutoMovieEngineQuaternion.prepareAxisAngle(target.approach),
          point: near(target),
        };
      }
      return placed(
        fixed.palm,
        previous.point,
        tilted(previous.tilt(tilt), previous.alignment),
      );
    };
  }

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
  export function oblique(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): number {
    const rest: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      poseBones(body, { skeleton: body.skeleton.id, root: null, joints: [] });
    const hand: IAutoMovieResolvedBone = rest.get(`${side}Hand`)!;
    const unturn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      hand.worldRotation,
    );
    function local(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
      return AutoMovieEngineQuaternion.rotateVector(
        unturn,
        AutoMovieEngineVector3.subtract(
          rest.get(bone)!.worldPosition,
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
    const laid: (target: HumanGrasp.IFrame, tilt?: number) => IAutoMovieMotionHumanHand.IWrist =
      prepare(body, side);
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
}

/*
 * A reference grasp target, any frame serving: `HumanGraspHand.oblique` reads
 * on it which sign of tilt lays a wrapped axis along the palm's diagonal.
 */
const REFERENCE: HumanGrasp.IFrame = {
  point: { x: 0, y: 0, z: 0 },
  approach: { x: 0, y: 0, z: 1 },
  axis: { x: 1, y: 0, z: 0 },
  width: 0,
};

/*
 * The record of `ITurnsPrevious`'s site.
 */
type ITurnsPrevious = {
  turn: number;
  alignment: IAutoMovieQuaternion;
  tilt: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle>;
  point: IAutoMovieVector3;
};

/*
 * A hand's body-local grasp geometry.
 */
interface IHand {
  /*
   * The flat palm's wrist-local point, metres.
   */
  palm: IAutoMovieVector3;

  /*
   * The grip frame's alignment onto world directions.
   */
  align: ReturnType<typeof HumanHand.prepareAlignment>;
}

/*
 * Read a hand's flat grip frame and palm point.
 */
function geometry(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IHand {
  const grip: IAutoMovieMotionHumanHand.IFrame = HumanHand.offset(
    body,
    side,
    "grip",
    "flat",
  );
  const palm: IAutoMovieVector3 = HumanHand.offset(
    body,
    side,
    "palm",
    "flat",
  ).point;
  return { palm, align: HumanHand.prepareAlignment(grip) };
}

/*
 * The grasped part's near surface: half the width back from the grip point
 * along the approach.
 */
function near(target: HumanGrasp.IFrame): IAutoMovieVector3 {
  return AutoMovieEngineVector3.subtract(
    target.point,
    AutoMovieEngineVector3.scale(target.approach, target.width / 2),
  );
}

/*
 * The alignment turned by the tilt about the approach, normalized.
 */
function tilted(
  around: IAutoMovieQuaternion,
  turn: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  return AutoMovieEngineQuaternion.normalize(AutoMovieEngineQuaternion.multiply(around, turn));
}

/*
 * The wrist that puts the palm's point on the near surface at a rotation.
 */
function placed(
  palm: IAutoMovieVector3,
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IAutoMovieMotionHumanHand.IWrist {
  return {
    point: AutoMovieEngineVector3.subtract(point, AutoMovieEngineQuaternion.rotateVector(rotation, palm)),
    rotation,
  };
}
