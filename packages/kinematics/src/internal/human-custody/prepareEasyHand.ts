import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { easedAttitude } from "../body-solve/easedAttitude";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import type { IRig } from "../performance/retainedRigs";

/**
 * Prepare the attitude in which a hand holds something at a place with ease: the
 * arm reaches there from where the body stands, bent as it already is, and the
 * wrist and the forearm are not turned.
 *
 * @returns The world attitude of the hand bone, null without a measured arm.
 */
export function prepareEasyHand(rig: IRig, side: AutoMovieHumanSide) {
  const grip = rig.sites.get(side === "left" ? "gripLeft" : "gripRight");
  const fit = rig.resolve && rig.skeleton ? prepareLimbFit(rig, `${side}Arm`, true) : null;
  if (!grip || !fit) return null;
  const palm: number = V.length(grip.frame.position);
  return function ease(actor: Reader.ISubject, place: IAutoMovieVector3): IAutoMovieQuaternion | null {
    const shoulder = actor.bones?.[Index[`${side}UpperArm`]];
    const elbow = actor.bones?.[Index[`${side}LowerArm`]];
    if (!actor.bones || !shoulder || !elbow) return null;
    const world = Rigid.preparePoint(actor.root);
    const way: IAutoMovieVector3 = V.subtract(place, world(shoulder.worldPosition));
    const length: number = V.length(way);
    if (length <= palm) return null;
    const pose = actor.motion?.pose ?? { skeleton: rig.skeleton!.id, root: null, joints: [] };
    const reached = fit(actor.root, pose, actor.bones, { point: V.addScaled(place, way, -palm / length),
      bend: world(elbow.worldPosition), reach: "toward" }, "grip");
    return reached.success ? easedAttitude(rig, { ...actor,
      motion: { pose: reached.value.pose, expression: null } }, `${side}Arm`) : null;
  };
}
