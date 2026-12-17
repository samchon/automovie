import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPerformerReader,
} from "@automovie/interface";

import type { IOverheadPartnerHandGapProps } from "../IOverheadPartnerHandGapProps";
import { UPPER } from "../place-over-head-hand-gap/UPPER";

/** The path follows authored region frames even on a rig with sparse colliders. */
export function readOverheadRecipient(
  partner: Pick<IAutoMovieMotionHumanPerformerReader, "body" | "prepareBones">,
  time: number,
): IOverheadPartnerHandGapProps {
  const { body } = partner;
  const { crown, nape, throat, sternum } = body.surfaces.regions;
  const requested: Set<AutoMovieHumanoidBone> = new Set([
    crown.bone,
    nape.bone,
    throat.bone,
    sternum.bone,
  ]);
  const upper: IAutoMovieMotionHumanColliders.ISegment[] = [];
  for (const segment of body.colliders.segments) {
    const bone: AutoMovieHumanoidBone = segment.bone as AutoMovieHumanoidBone;
    if (!UPPER.includes(bone)) continue;
    upper.push(segment);
    requested.add(bone);
  }
  return { body, upper, bones: partner.prepareBones([...requested])(time) };
}
