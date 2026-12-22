import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { AutoMovieHumanoidBone, IAutoMovieQuaternion, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { ILimbHold } from "../human-support/ILimbHold";
import type { IStanceLive } from "../human-support/IStanceLive";
import { type IRig, rigSite } from "../performance/retainedRigs";
import type { IFloorPosture } from "./IFloorPosture";
import type { IFloorWindow } from "./IFloorWindow";
import { floorSite } from "./floorSite";
import { layFlat } from "./layFlat";

/**
 * Hold a hand or a foot on the floor.
 *
 * A palm and a sole lie flat, with the heading that the posture lands them with.
 * A heel, a ball or a toe keeps its place alone, and the posture turns the foot
 * about it.
 *
 * @param tip The hand or the foot.
 * @param landing The posture in which the part lands.
 */
export function holdFloorLimb(
  rig: IRig, tip: AutoMovieHumanoidBone, { bearing, start, end, place }: IFloorWindow, landing: IFloorPosture,
): ILimbHold {
  const { bone, frame } = floorSite(rig, bearing.site)!;
  const own: boolean = bone === tip;
  if (own && (bearing.site.startsWith("palm") || bearing.site.startsWith("sole"))) {
    const posed: IAutoMovieQuaternion = Q.multiply(landing.rotation, landing.bones[Index[tip]]!.worldRotation);
    const rotation: IAutoMovieQuaternion = layFlat(posed, frame.rotation);
    const held: IAutoMovieRigidTransform = { position: V.subtract(place, Q.rotateVector(rotation, frame.position)), rotation };
    return { start, end, turned: true, contact: frame.position, at: (): IAutoMovieRigidTransform => held };
  }
  return { start, end, turned: false, contact: own ? frame.position : null, at(live: IStanceLive): IAutoMovieRigidTransform {
    const foot: IAutoMovieRigidTransform = Rigid.bone(live.bones[Index[tip]]!);
    const reach: IAutoMovieVector3 = V.subtract(rigSite(rig, live.bones, bearing.site)!.position, foot.position);
    return {
      position: V.subtract(place, Q.rotateVector(live.root.rotation, reach)),
      rotation: Q.multiply(live.root.rotation, foot.rotation),
    };
  } };
}
