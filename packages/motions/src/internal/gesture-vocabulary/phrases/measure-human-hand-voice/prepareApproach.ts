import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../../../body-kinematics/preparePoseBones";
import type { IEntryApproach as IMeasureHumanHandVoiceEntryApproach } from "./IEntryApproach";

/** Read the entry approach only as a final tie cost for otherwise equal voicings. */
export function prepareApproach(
  context: IAutoMovieMotionHumanActionContext,
  reader: IAutoMovieMotionHumanPropReader,
): (site: string, side: AutoMovieHumanSide) => number {
  const pose: IAutoMovieResolvedBones = preparePoseBones(context.body, ["leftHand", "rightHand"])(
    context.entry.pose,
  );
  const toWorld = AutoMovieCoreRigidTransform.preparePoint(
    reader.frame(context.offset),
  );
  const affordances = new Map(
    reader.prop.affordances?.map(
      (item: IAutoMovieAffordance): [string, IAutoMovieVector3] => [
        item.id,
        item.frame.translation,
      ],
    ),
  );
  const placed = new Map<string, IMeasureHumanHandVoiceEntryApproach>();
  return (site: string, side: AutoMovieHumanSide): number => {
    let target: IMeasureHumanHandVoiceEntryApproach | undefined = placed.get(
      site,
    );
    if (target === undefined) {
      target = {
        point: toWorld(affordances.get(site) ?? reader.prop.points[site]!.point),
        hands: {},
      };
      placed.set(site, target);
    }
    const cached: number | undefined = target.hands[side];
    if (cached !== undefined) return cached;
    const wrist: IAutoMovieVector3 | undefined = pose[AutoMovieCoreBoneIndex[`${side}Hand`]]?.worldPosition;
    const distance: number = wrist === undefined
      ? Infinity
      : AutoMovieCoreVector3.distance(wrist, target.point);
    target.hands[side] = distance;
    return distance;
  };
}
