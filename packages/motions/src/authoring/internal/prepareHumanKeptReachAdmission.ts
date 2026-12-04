import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionTargetPerson,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuditTangleMargin } from "../../audit/internal/AutoMovieMotionHumanAuditTangleMargin";
import { humanArmTrajectoryGrid } from "../../internal/arm-trajectory/humanArmTrajectoryGrid";
import {
  prepareAssembleHumanPosture,
} from "../../internal/body-kinematics/prepareAssembleHumanPosture";
import { prepareHumanColliderPlacement } from "../../internal/collider-placement/prepareHumanColliderPlacement";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";

/* Read the arm's actual displayed interpolant against both partners' probes. */
export function prepareHumanKeptReachAdmission(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  target: IAutoMovieMotionTargetPerson,
): (
  span: IAutoMovieMotionHumanArmPlanned.ISpan,
  read: (t: number) => IAutoMovieMotionHumanPosture,
) => IPartnerOverlap[] {
  const partner = context.performer(target.subject);
  const own = context.body.tangle;
  const other = partner.body.tangle;
  const shape = prepareAssembleHumanPosture(context.body);
  const bones = preparePoseBones(context.body, context.body.colliders.bones);
  const partnerBones = partner.prepareBones(partner.body.colliders.bones);
  const place = prepareHumanColliderPlacement(context.body);
  const placePartner = prepareHumanColliderPlacement(partner.body);
  const entering =
    AutoMovieMotionHumanAuditTangleMargin.prepareEnteringFrame(own);
  const enteringPartner =
    AutoMovieMotionHumanAuditTangleMargin.prepareEnteringFrame(other);
  const forward =
    AutoMovieMotionHumanAuditTangleMargin.prepareEnteringReadings(own, other);
  const reverse =
    AutoMovieMotionHumanAuditTangleMargin.prepareEnteringReadings(other, own);
  const arm = own.arms[side];
  const ownArm = (index: number): boolean => arm[Math.floor(
    index / other.parts.length,
  )]!;
  const intoArm = (index: number): boolean => arm[index % own.parts.length]!;
  return (span, read): IPartnerOverlap[] => {
    const times = humanArmTrajectoryGrid(span);
    const failures: IPartnerOverlap[] = [];
    function check(time: number): void {
      const mine = entering(place(bones(shape(read(time)).pose)));
      const theirs = enteringPartner(
        placePartner(partnerBones(context.offset + time)),
      );
      const depth = Math.max(
        0,
        ...forward(mine, theirs, ownArm).map((pair) => pair.depth),
        ...reverse(theirs, mine, intoArm).map((pair) => pair.depth),
      );
      if (depth > AutoMovieEngineFilmTolerance.SELF)
        failures.push({ time, depth });
    }
    // Inspect the actual curve inside each solver interval as well as at its
    // ends. The regular swept pass still checks the whole path between poses.
    for (let i = 0; i + 1 < times.length; ++i) {
      const start = times[i]!;
      const width = times[i + 1]! - start;
      for (const share of [0, 0.25, 0.5, 0.75]) check(start + share * width);
    }
    check(span.end);
    return failures;
  };
}

interface IPartnerOverlap {
  time: number;
  depth: number;
}
