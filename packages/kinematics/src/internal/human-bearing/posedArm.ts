import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IPosedBody } from "./IPosedBody";

/** The world place of a shoulder and the metres from it to the wrist of a straight arm, null without an arm. */
export function posedArm({ root, bones }: IPosedBody, side: AutoMovieHumanSide): { shoulder: Vector; length: number } | null {
  const shoulder = bones[Index[`${side}UpperArm`]]?.worldPosition;
  const elbow = bones[Index[`${side}LowerArm`]]?.worldPosition;
  const wrist = bones[Index[`${side}Hand`]]?.worldPosition;
  return shoulder && elbow && wrist ? {
    shoulder: Rigid.preparePoint(root)(shoulder), length: V.distance(shoulder, elbow) + V.distance(elbow, wrist),
  } : null;
}
