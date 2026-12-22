import { AutoMovieGeometryBoneIndex as Index, AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { handSite } from "../human-goals/handSite";
import { type IRig, rigSite } from "../performance/retainedRigs";

/**
 * A surface of a hand in the frame of the hand bone, with the fingers as they are
 * posed, null for a surface that is not measured. The wrist is the bone's own
 * origin with the axes of the palm.
 */
export function handSurface(
  rig: IRig,
  actor: Reader.ISubject,
  side: AutoMovieHumanSide,
  surface?: IAutoMovieMotionHumanHand.Surface,
): Frame | null {
  const wrist = actor.bones?.[Index[`${side}Hand`]];
  const posed: Frame | undefined = actor.bones ? rigSite(rig, actor.bones, handSite(side, surface)) : undefined;
  if (!wrist || !posed) return null;
  const local: Frame = Rigid.prepareRelative(Rigid.bone(wrist))(posed);
  return surface === "wrist" ? { position: { x: 0, y: 0, z: 0 }, rotation: local.rotation } : local;
}
