import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanGraspUse,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePose,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { motionFailure } from "../motion/motionFailure";
import { rigSite, type IRig } from "../performance/retainedRigs";

/** Choose one rigid attachment admissible both at closure and in use. */
export function prepareUseHandle(
  rig: IRig, owner: Reader.ISubject, side: AutoMovieHumanSide, action: string,
  entry: Frame, handle: Frame, grip: Frame, tip: Frame | undefined,
  use: IAutoMovieMotionHumanGraspUse.IUse, symmetry: "round" | "half" | "none" | undefined,
  diameter: number | null | undefined,
): IAutoMovieResult<{ handle: Frame; pose: IAutoMoviePose }, IAutoMovieCompilerFinding, null> {
  const { bones, root } = owner;
  const shoulder = bones?.[Index[`${side}UpperArm`]]?.worldPosition;
  const elbow = bones?.[Index[`${side}LowerArm`]]?.worldPosition;
  const hand = bones?.[Index[`${side}Hand`]];
  if (!tip || !(V.distance(tip.position, handle.position) > 0))
    return motionFailure("motion.custody", "affordance", use.tip, "a working point distinct from the handle",
      "The tool has no measured line of use.", ["use", "tip"]);
  if (!symmetry || !diameter || !(diameter > 0 && Number.isFinite(diameter)))
    return motionFailure("motion.custody", "affordance", use.tip, "a handle with symmetry and diameter",
      "The gripping surface cannot be placed.", ["target"]);
  const fit = prepareLimbFit(rig, `${side}Arm`);
  if (!fit || !bones || !rig.skeleton || !shoulder || !elbow || !hand || use.line === "along" ||
      use.line === "worn" || use.round)
    return motionFailure("motion.custody", "service", use.line, "a measured arm presenting a tool",
      "The requested presentation needs another placement law.", ["use"]);
  const at = typeof use.at === "object" ? use.at.region ?? use.at.type : use.at;
  const place = at && at !== "ahead" ? rigSite(rig, bones, at) : undefined;
  if (at && at !== "ahead" && !place)
    return motionFailure("motion.custody", "reference", at, "a measured use site on the wearer",
      "The presentation site is unavailable.", ["use", "at"]);
  const up = { x: 0, y: 1, z: 0 };
  const ahead = { x: 0, y: 0, z: 1 };
  const level = place ? V.scale(ahead, -1) : ahead;
  const direction = use.line === "forearm" ? level : use.line === "square" ? up :
    use.line === "oblique" ? V.normalize(V.add(level, up)) : { x: side === "right" ? 1 : -1, y: 0, z: 0 };
  const shaft = V.normalize(V.subtract(tip.position, handle.position));
  const pose = owner.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] };
  const toWorld = Rigid.prepareCompose(root);
  const point = Rigid.preparePoint(root);
  const joint = Rigid.prepareParent(grip);
  const upper = V.distance(elbow, shoulder);
  const lower = V.distance(hand.worldPosition, elbow);
  // A right angle presents the forearm horizontally ahead of the shoulder.
  // Its two offsets are the measured bone lengths of this performer.
  const bend = V.addScaled(shoulder, up, -upper);
  const presented = V.addScaled(bend, ahead, lower);
  const forearm = V.normalize(V.subtract(hand.worldPosition, elbow));
  const neutral = Q.multiply(Rotation.prepareShortestArcFrom(forearm)(ahead), hand.worldRotation);
  const close = Rigid.prepareCompose(entry);
  const axis = Rigid.prepareRelative(close(handle))({ position: point(shoulder), rotation: root.rotation }).position;
  const roll = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const turn = symmetry === "round" ? Math.atan2(axis.z, axis.y) / Q.DEG2RAD : 0;
  const rotations = symmetry === "none" ? [0] : [turn, turn + 180];
  const approach = Rigid.prepareCompose(handle);
  const pole = point(elbow);
  const usePole = point(bend);
  const shoulderWorld = point(shoulder);
  const entered = V.subtract(pole, shoulderWorld);
  // The handle runs along local X. A transverse wrap puts that axis
  // across the hand (grip Z). For a round shaft presented in line with
  // the forearm, also try a lengthwise hold (grip X). Both oppose the
  // surface normal and keep the grip on the measured cylinder.
  const transverse = [
    { x: Math.SQRT1_2, y: 0, z: Math.SQRT1_2, w: 0 },
    { x: -Math.SQRT1_2, y: 0, z: Math.SQRT1_2, w: 0 },
  ];
  const wraps = symmetry === "round" && use.line === "forearm"
    ? [{ x: 1, y: 0, z: 0, w: 0 }, { x: 0, y: 0, z: 1, w: 0 }, ...transverse]
    : transverse;
  for (const angle of rotations) {
    const spin = roll(angle);
    const position = Q.rotateVector(spin, { x: 0, y: diameter / 2, z: 0 });
    for (const wrap of wraps) {
      const rotation = Q.multiply(spin, wrap);
      const attachment = approach({ position, rotation });
      const wrist = joint(close(attachment));
      if (V.distance(shoulderWorld, wrist.position) > upper + lower) continue;
      const relative = Rigid.prepareCompose(grip)(Rigid.inverse(attachment));
      const line = Q.rotateVector(Q.multiply(neutral, relative.rotation), shaft);
      const orientation = Q.multiply(Rotation.prepareShortestArcFrom(line)(direction), neutral);
      const target = place ? V.subtract(place.position,
        Q.rotateVector(orientation, Rigid.preparePoint(relative)(tip.position))) : presented;
      const key = toWorld({ position: target, rotation: orientation });
      if (!fit(root, pose, bones, { rotation: key.rotation, point: key.position, bend: usePole, reach: "exact" }, action).success)
        continue;
      // At full extension the entered elbow may lie on the goal ray.
      // In that case retain the bend plane of the presentation.
      const ray = V.subtract(wrist.position, shoulderWorld);
      const closurePole = V.length(V.cross(ray, entered)) > 0 ? pole : usePole;
      const closure = fit(root, pose, bones, { point: wrist.position, rotation: wrist.rotation, bend: closurePole,
        reach: "exact", contact: grip.position }, action);
      if (closure.success) return { success: true, value: { handle: attachment, pose: closure.value.pose } };
    }
  }
  return motionFailure("motion.custody", "reach", use.tip, "one grasp reaching both closure and presentation",
    "The measured arm cannot use this tool from the available grips.", ["use"]);
}
