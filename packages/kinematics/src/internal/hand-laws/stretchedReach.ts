import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryHumanoidRomOperations as Humanoid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { insetRange } from "../body-solve/insetRange";
import { armReachRadius } from "../human-action/armReachRadius";
import type { Rigs } from "../performance/retainedRigs";

/** Metres from the shoulder to the wrist of an arm that is as straight as its elbow goes, null without a posed arm. */
export function stretchedReach(
  rig: NonNullable<ReturnType<Rigs["get"]>>,
  { bones }: Pick<Reader.ISubject, "bones">,
  side: AutoMovieHumanSide,
): number | null {
  const joint: AutoMovieHumanoidBone = `${side}LowerArm`;
  const shoulder = bones?.[Index[`${side}UpperArm`]];
  const elbow = bones?.[Index[joint]];
  const wrist = bones?.[Index[`${side}Hand`]];
  if (!shoulder || !elbow || !wrist) return null;
  const constraint = rig.skeleton?.bones.find(({ bone }) => bone === joint)?.constraint ??
    Humanoid.DEFAULT_HUMANOID_ROM[joint];
  return armReachRadius(V.distance(shoulder.worldPosition, elbow.worldPosition),
    V.distance(elbow.worldPosition, wrist.worldPosition),
    { type: "bend", least: (constraint && insetRange(constraint).flexion?.min) ?? 0 });
}
