import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type { IAutoMovieMotionHumanAuditMotion, IAutoMovieMotionHumanBody, AutoMovieHumanoidBone, IAutoMovieBone } from "@automovie/interface";
import { personContactSupport } from "../../law/personContactSupport";
import { prepareHumanAuditWindowHold } from "../../floor-contact-audit/prepareHumanAuditWindowHold";
import { readHumanAuditContactWindows } from "../../floor-contact-audit/readHumanAuditContactWindows";
import type { IAutoMovieMotionHumanAuditExemption } from "../../human-motion-verdict/IAutoMovieMotionHumanAuditExemption";

import type { Pair as IAutoMovieMotionHumanAuditExemptionPair } from "../../human-motion-verdict/i-auto-movie-motion-human-audit-exemption/Pair";
import { group as autoMovieMotionHumanAuditTangleModelGroup } from "../../body-kinematics/auto-movie-motion-human-audit-tangle-model/group";

/**
 * The declared contacts of a person with their own body, as bone pairs and
 * spans.
 */
export function exemptions(
  motion: IAutoMovieMotionHumanAuditMotion,
  subject: string,
  body: IAutoMovieMotionHumanBody,
): IAutoMovieMotionHumanAuditExemption[] {
  const out: IAutoMovieMotionHumanAuditExemption[] = [];
  for (const window of readHumanAuditContactWindows(
    motion,
    subject,
  )) {
    const support: typeof window.contact.support = window.contact.support;
    if (support.kind !== "person" || support.subject !== subject) continue;

    // An arm's segment declared lying on a segment of the same person: read
    // only beyond the skin's give (`AutoMovieEngineFilmTolerance.SELF`).
    const destination: ReturnType<typeof personContactSupport> =
      personContactSupport(support);
    if (destination.type === "bone") {
      out.push({
        holds: prepareHumanAuditWindowHold(motion, window),
        pairs: [
          [window.contact.part as AutoMovieHumanoidBone, destination.bone],
        ],
        depth: AutoMovieEngineFilmTolerance.SELF,
      });
      continue;
    }
    const part: string = window.contact.part;
    if (part !== "leftHand" && part !== "rightHand") continue;
    const touched: AutoMovieHumanoidBone =
      body.surfaces.regions[destination.region].bone;
    const pairs: IAutoMovieMotionHumanAuditExemptionPair[] = [];
    for (const bone of body.skeleton.bones as IAutoMovieBone[])
      if (autoMovieMotionHumanAuditTangleModelGroup(bone.bone) === part)
        pairs.push([bone.bone, touched]);
    out.push({
      holds: prepareHumanAuditWindowHold(motion, window),
      pairs,
    });
  }
  return out;
}
