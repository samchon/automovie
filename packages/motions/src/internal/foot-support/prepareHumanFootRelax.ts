import {
  AutoMovieCoreAnkleDorsiflexion,
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareHumanFootPoint } from "../dance-choreography/prepareHumanFootPoint";
import { WALK_LEG_ANKLE } from "../locomotion/WALK_LEG_ANKLE";
import { prepareWalkLegLean } from "../locomotion/prepareWalkLegLean";
import { walkLegDorsal } from "../locomotion/walkLegDorsal";
import { prepareHipJoints } from "../rider-placement/equestrian/prepareHipJoints";
import { HUMAN_FOOT_RELAX_PASSES } from "./HUMAN_FOOT_RELAX_PASSES";
import type { IHumanFootHeadingPitch } from "./IHumanFootHeadingPitch";
import { humanFootHeadingPitch } from "./humanFootHeadingPitch";
import { humanFootRoll } from "./humanFootRoll";
import { prepareHumanFootPivotPlacement } from "./prepareHumanFootPivotPlacement";
import { prepareHumanFootRotation } from "./prepareHumanFootRotation";
import { sideways } from "./sideways";

/**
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
          AutoMovieCoreVector3.add(
            placement.ankle,
            AutoMovieCoreQuaternion.rotateVector(placement.rotation, edge),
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
        AutoMovieCoreAnkleDorsiflexion.unloaded -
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
    // Turning about the bearing moves the ankle and changes both lean angles.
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
      if (excess <= 1e-6 && Math.abs(asked + over - roll) <= 1e-6) return foot;
      if (excess > 1e-6) pitch -= excess;
      roll = asked + over;
      // A foot that bears on an edge the law names (`humanFootEdge`), the
      // one it rolls onto past the range, turns about that edge throughout,
      // so the point it bears on holds.
      foot = turned(bearing, direction.heading, pitch, 0, roll);
    }
    // The quick substitutions need not contract near a straight knee.
    // For a fixed pitch, the two vertical edges bracket every attainable
    // lateral lean. Solve the roll against the displaced ankle first.
    function atPitch(angle: number): IAutoMovieMotionHumanFoot.IPlacement {
      const at = (r: number): IAutoMovieMotionHumanFoot.IPlacement =>
        turned(bearing, direction.heading, angle, 0, r);
      const miss = (r: number): number =>
        asked + sideways(hip, at(r).ankle, direction.heading, asked) - r;
      const delta: number = miss(asked);
      if (Math.abs(delta) <= 1e-6) return at(asked);
      const edge: number = delta > 0 ? 90 : -90;
      const solved: number = AutoMovieCoreMath.bracketedBisection(
        (r: number): boolean => miss(r) * delta > 0,
        asked,
        edge,
        1e-8,
      );
      return at(solved);
    }
    function legal(
      value: IAutoMovieMotionHumanFoot.IPlacement,
      angle: number,
    ): boolean {
      return lean(hip, value.ankle) + angle <= limit + 1e-6 &&
        Math.abs(sideways(hip, value.ankle, direction.heading, humanFootRoll(value.rotation))) <= 1e-6;
    }
    if (legal(foot, pitch)) return foot;
    const rolled: IAutoMovieMotionHumanFoot.IPlacement = atPitch(pitch);
    if (legal(rolled, pitch)) return rolled;
    // The shank's principal lean is at most 180 degrees. Keep a known
    // feasible endpoint even at a branch change of the two-bone solve.
    const low: number = limit - 180;
    const pointed: IAutoMovieMotionHumanFoot.IPlacement = atPitch(low);
    if (!legal(pointed, low))
      throw new Error("The planted ankle has no reachable roll at its bearing");
    const solved: number = AutoMovieCoreMath.bracketedBisection(
      (p: number): boolean => legal(atPitch(p), p),
      low,
      pitch,
      1e-6,
      "lower",
    );
    return atPitch(solved);
  };
}
