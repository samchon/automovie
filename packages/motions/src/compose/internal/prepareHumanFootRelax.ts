import {
  AutoMovieEngineAnkleDorsiflexion,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFootHeadingPitch } from "../../posture/internal/IHumanFootHeadingPitch";
import { humanFootHeadingPitch } from "../../posture/internal/humanFootHeadingPitch";
import { humanFootRoll } from "../../posture/internal/humanFootRoll";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHipJoints } from "../../posture/internal/prepareHipJoints";
import { prepareHumanFootPivotPlacement } from "../../posture/internal/prepareHumanFootPivotPlacement";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { prepareHumanFootRotation } from "../../posture/internal/prepareHumanFootRotation";
import { WALK_LEG_ANKLE } from "../locomotion/WALK_LEG_ANKLE";
import { prepareWalkLegLean } from "../locomotion/prepareWalkLegLean";
import { walkLegDorsal } from "../locomotion/walkLegDorsal";
import { HUMAN_FOOT_RELAX_PASSES } from "./HUMAN_FOOT_RELAX_PASSES";
import { HUMAN_FOOT_RELAX_ROLL_LEAST } from "./HUMAN_FOOT_RELAX_ROLL_LEAST";
import { HUMAN_FOOT_RELAX_ROLL_MOST } from "./HUMAN_FOOT_RELAX_ROLL_MOST";

/*
 * The placement a foot bearing a share of the weight can hold.
 * Parameter body: The body.
 * Parameter side: Which foot.
 * Parameter ball: Whether the heel rises about the ball the foot bears on, for a
 * support held under the ball (a line, a stirrup); about the toes' joint when
 * false.
 * Parameter edge: The forefoot edge a foot rolled past the ankle's range bears on
 * and turns about, in the foot's rest frame from the ankle
 * (`humanFootEdge`); the pivot above when absent.
 * Returns: The placement with its heel raised about the toes' joint where the
 * ask would pass the limit, else the ask, at the posture written so far, read
 * for its root, heading and pelvis, the placement the law asks, the share of
 * the weight the foot bears, 0 to 1, none when absent, and whether the forefoot
 * is on the floor, so the heel rises about it; a foot in the air turns about
 * its ankle instead.
 */
export function prepareHumanFootRelax(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  ball: boolean = false,
  edge?: IAutoMovieVector3,
): (
  posture: IAutoMovieMotionHumanPosture,
  placement: IAutoMovieMotionHumanFoot.IPlacement,
  weight?: number,
  grounded?: boolean,
) => IAutoMovieMotionHumanFoot.IPlacement {
  const left: boolean = side === "left";
  const leaning: ReturnType<typeof prepareWalkLegLean> =
    prepareWalkLegLean(body);
  const pivot: IAutoMovieMotionHumanFoot.Point = ball ? "ball" : "mtp";
  const point: (
    placement: IAutoMovieMotionHumanFoot.IPlacement,
  ) => IAutoMovieVector3 =
    edge === undefined
      ? prepareHumanFootPoint(body, side, pivot)()
      : (
          placement: IAutoMovieMotionHumanFoot.IPlacement,
        ): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(
            placement.ankle,
            AutoMovieEngineQuaternion.rotateVector(placement.rotation, edge),
          );
  const turned: ReturnType<typeof prepareHumanFootPivotPlacement> =
    prepareHumanFootPivotPlacement(
      body,
      side,
      edge === undefined
        ? { type: "socket", socket: pivot }
        : { type: "offset", offset: edge },
    );
  const hipsOf: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    placement: IAutoMovieMotionHumanFoot.IPlacement,
    weight: number = 0,
    grounded: boolean = true,
  ): IAutoMovieMotionHumanFoot.IPlacement => {
    const hips: ReturnType<ReturnType<typeof prepareHipJoints>> = hipsOf(
      posture.root,
      humanPostureHeading(posture),
      posture.joints.hips,
    );
    const hip: IAutoMovieVector3 = left ? hips.left : hips.right;
    const direction: IHumanFootHeadingPitch = humanFootHeadingPitch(
      placement.rotation,
    );
    const lean: (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number =
      leaning(direction.heading);
    // A foot in the air turns toes down about its ankle until it is within
    // the passive dorsal range; a pointed foot is left as it is.
    if (!grounded) {
      const most: number =
        AutoMovieEngineAnkleDorsiflexion.unloaded -
        WALK_LEG_ANKLE -
        lean(hip, placement.ankle);
      return direction.pitch <= most
        ? placement
        : {
            ankle: placement.ankle,
            rotation: prepareHumanFootRotation(direction.heading, 0)(most),
          };
    }
    const bearing: IAutoMovieVector3 = point(placement);
    const dorsal: number = walkLegDorsal(weight);
    // The ankle's room at the shank's lean is closed form; raising the heel
    // about the toes' joint moves the ankle and so the lean, so the excess
    // is taken off again from where it leaves the ankle, a fixed number of
    // times (`PASSES`).
    const limit: number = dorsal - WALK_LEG_ANKLE;
    const asked: number = humanFootRoll(placement.rotation);
    let foot: IAutoMovieMotionHumanFoot.IPlacement = placement;
    let pitch: number = direction.pitch;
    let roll: number = asked;
    for (let pass: number = 0; pass < HUMAN_FOOT_RELAX_PASSES; pass++) {
      const excess: number = lean(hip, foot.ankle) + pitch - limit;
      // A shank leaning sideways past the ankle's roll rolls the foot onto
      // the forefoot's edge about the same pivot, as a foot rolls onto the
      // ball's edge; within the range the foot keeps the roll asked.
      const over: number = sideways(hip, foot.ankle, direction.heading, asked);
      if (excess <= 1e-6 && Math.abs(over) <= 1e-6) break;
      if (excess > 1e-6) pitch -= excess;
      roll = asked + over;
      // A foot that bears on an edge the law names (`humanFootEdge`), the
      // one it rolls onto past the range, turns about that edge throughout,
      // so the point it bears on holds.
      foot = turned(bearing, direction.heading, pitch, 0, roll);
    }
    return foot;
  };
}

/*
 * How far a foot must roll past the roll asked of it so the ankle stays within
 * its range: the shank's lean across the foot from the vertical, the hip over
 * the ankle, less the ankle's own roll range (`AutoMovieEngineDefaultHumanoidRom`'s foot
 * abduction), signed as `humanFootRoll`.
 * Parameter hip: The hip joint, world metres.
 * Parameter ankle: The ankle joint, world metres.
 * Parameter heading: The foot's heading, degrees.
 * Parameter asked: The roll the placement asks, degrees.
 * Returns: Degrees to add to the roll; zero within the range.
 */
function sideways(
  hip: IAutoMovieVector3,
  ankle: IAutoMovieVector3,
  heading: number,
  asked: number,
): number {
  const yaw: number = (heading * Math.PI) / 180;
  // The foot's lateral axis on the floor (`humanFootHeading` reads its
  // heading off that axis: +X at rest).
  const across: number =
    (hip.x - ankle.x) * Math.cos(yaw) - (hip.z - ankle.z) * Math.sin(yaw);
  const up: number = hip.y - ankle.y;
  if (up <= 1e-9) return 0;
  // A shank leaning toward +X asks the foot's -X border up: the roll that
  // lays the sole square to the shank is minus the lean.
  const square: number = -(Math.atan2(across, up) * 180) / Math.PI;
  const demand: number = square - asked;
  return demand > HUMAN_FOOT_RELAX_ROLL_MOST
    ? demand - HUMAN_FOOT_RELAX_ROLL_MOST
    : demand < HUMAN_FOOT_RELAX_ROLL_LEAST
      ? demand - HUMAN_FOOT_RELAX_ROLL_LEAST
      : 0;
}
