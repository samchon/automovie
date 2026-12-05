import type { IAutoMovieMotionHumanAuditTangleModel, AutoMovieHumanSide, IAutoMovieMotionHumanAuditTangle } from "@automovie/interface";
import { prepareMotionHumanAuditDepths } from "../prepareMotionHumanAuditDepths";

import type { IArmPair } from "./IArmPair";
import type { IArmPart } from "./IArmPart";
import { prepareCentre as autoMovieMotionHumanAuditTangleModelPrepareCentre } from "../../body-kinematics/auto-movie-motion-human-audit-tangle-model/prepareCentre";
import { prepareBeyond as autoMovieMotionHumanAuditTangleModelPrepareBeyond } from "../../body-kinematics/auto-movie-motion-human-audit-tangle-model/prepareBeyond";

/**
 * The (arm segment, body segment) pairs `AutoMovieMotionHumanAuditTangle.prepareArm`
 * reads, in the order it reads them: each of the arm's segments that `among`
 * names, against each segment of the rest of the body it names that is neither
 * the same part nor joined to it.
 *
 * They depend only on the model, the arm and the bones `among` names, so they
 * are filtered once for those, as Bullet filters a pair once when it enters the
 * overlapping pair cache and dispatches only the pairs kept there
 * (`btHashedOverlappingPairCache::addOverlappingPair`, bullet3 d3afe76,
 * src/BulletCollision/BroadphaseCollision/btOverlappingPairCache.h:123).
 */
export function armPairs(
  m: IAutoMovieMotionHumanAuditTangleModel.IModel,
  side: AutoMovieHumanSide,
  among: IAutoMovieMotionHumanAuditTangle.IAmong | undefined,
): IArmPair[] {
  const mine: readonly boolean[] =
    side === "left" ? m.arms.left : m.arms.right;
  // The arm's parts and the body's that the reading may pair, by their places.
  const arm: (IArmPart | undefined)[] = [];
  const rest: (IArmPart | undefined)[] = [];
  for (let k: number = 0; k < m.parts.length; k++) {
    const part: IAutoMovieMotionHumanAuditTangleModel.IPart = m.parts[k]!;
    if (
      among !== undefined &&
      !(mine[k] ? among.segments : among.obstacles).includes(part.bone)
    )
      continue;
    (mine[k] ? arm : rest)[k] = {
      probes: part.probes,
      centre: autoMovieMotionHumanAuditTangleModelPrepareCentre(part),
      depths: prepareMotionHumanAuditDepths(part.shapes),
    };
  }
  const out: IArmPair[] = [];
  for (let i: number = 0; i < arm.length; i++) {
    const a: IArmPart | undefined = arm[i];
    if (a === undefined) continue;
    for (let j: number = 0; j < rest.length; j++) {
      const b: IArmPart | undefined = rest[j];
      if (b === undefined || m.related[i]![j]!) continue;
      out.push({
        i,
        j,
        reach: m.parts[i]!.radius + m.parts[j]!.radius,
        mine: a,
        theirs: b,
        over: autoMovieMotionHumanAuditTangleModelPrepareBeyond(m, i, j),
        under: autoMovieMotionHumanAuditTangleModelPrepareBeyond(m, j, i),
      });
    }
  }
  return out;
}
