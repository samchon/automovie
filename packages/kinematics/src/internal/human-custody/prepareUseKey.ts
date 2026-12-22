import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanGraspUse,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { attitudeTrace } from "../body-solve/attitudeTrace";
import { motionFailure } from "../motion/motionFailure";
import { rigSite, type IRig } from "../performance/retainedRigs";
import type { GripKey } from "./GripKey";
import type { prepareEasyHand } from "./prepareEasyHand";

const UP: Vector = V.create(0, 1, 0);
const AHEAD: Vector = V.create(0, 0, 1);

/**
 * Prepare what the use of a tool asks of the hand that takes it: the tool lies on
 * the line of its use while the hand is at ease where the tool is presented.
 *
 * @param props.handle The handle in the prop's frame.
 * @param props.tip The working point in the prop's frame.
 * @param props.surface What of the hand holds the tool, in the frame of the hand bone.
 */
export function prepareUseKey(props: {
  readonly rig: IRig;
  readonly owner: Reader.ISubject;
  readonly side: AutoMovieHumanSide;
  readonly use: IAutoMovieMotionHumanGraspUse.IUse;
  readonly handle: Frame;
  readonly tip: Frame | undefined;
  readonly surface: Frame;
  readonly ease: NonNullable<ReturnType<typeof prepareEasyHand>>;
}): IAutoMovieResult<GripKey, IAutoMovieCompilerFinding, null> {
  const { rig, owner, side, use, handle, tip, surface, ease } = props;
  const bones = owner.bones;
  const shoulder = bones?.[Index[`${side}UpperArm`]], elbow = bones?.[Index[`${side}LowerArm`]];
  const wrist = bones?.[Index[`${side}Hand`]];
  if (!tip || V.distance(tip.position, handle.position) <= 0)
    return motionFailure("motion.custody", "affordance", use.tip, "a working point distinct from the handle",
      "The tool has no measured line of use.", ["use", "tip"],
      { termination: "missingEvidence", witness: { task: `useHandle:${use.tip}` } });
  if (!bones || !shoulder || !elbow || !wrist)
    return motionFailure("motion.custody", "service", use.line, "a measured arm presenting a tool",
      "The requested presentation needs another placement law.", ["use"]);
  const at = typeof use.at === "object" ? use.at.region ?? use.at.type : use.at;
  const place: Frame | null | undefined = at && at !== "ahead" ? rigSite(rig, bones, at) : undefined;
  if ((at && at !== "ahead" && !place) || ((use.line === "worn" || use.line === "along") && !place))
    return motionFailure("motion.custody", "reference", at ?? "worn", "a measured use site on the wearer",
      "The presentation site is unavailable.", ["use", "at"]);
  // The upper arm hangs and the forearm points ahead of it.
  const presented: Vector = place?.position ?? V.add(shoulder.worldPosition, V.create(0,
    -V.distance(elbow.worldPosition, shoulder.worldPosition), V.distance(wrist.worldPosition, elbow.worldPosition)));
  const hand = ease(owner, Rigid.preparePoint(owner.root)(presented));
  if (!hand) return motionFailure("motion.custody", "reach", use.tip, "a place that the arm can present a tool at",
    "The presentation lies in the shoulder.", ["use"]);
  // The socket of a hand at ease, seen by the body.
  const socket = Q.multiply(Q.multiply(Q.inverse(owner.root.rotation), hand), surface.rotation);
  const inward: Vector | undefined = place && V.scale(Q.rotateVector(place.rotation, UP), -1);
  const face: Vector = Q.rotateVector(tip.rotation, UP);
  if (use.line === "worn" && !use.round) {
    // The wear socket lies on the region, face to face.
    const worn = Q.multiply(Q.multiply(place!.rotation, { x: 0, y: 0, z: 1, w: 0 }), Q.inverse(tip.rotation));
    return { success: true, value: (rotation) => attitudeTrace(Q.multiply(worn, rotation), socket) };
  }
  const level: Vector = place ? V.scale(AHEAD, -1) : AHEAD;
  const [local, wanted]: readonly [Vector, Vector] = use.line === "along" || use.line === "worn" ? [face, inward!] : [
    V.normalize(V.subtract(tip.position, handle.position)),
    use.line === "forearm" ? level : use.line === "square" ? UP :
      use.line === "oblique" ? V.normalize(V.add(level, UP)) : V.create(side === "right" ? 1 : -1, 0, 0),
  ];
  // The least turn that brings the line onto its direction leaves the hand this near to its ease.
  return { success: true, value: (rotation) =>
    1 + 2 * V.dot(wanted, Q.rotateVector(socket, Q.rotateVector(Q.inverse(rotation), local))) };
}
