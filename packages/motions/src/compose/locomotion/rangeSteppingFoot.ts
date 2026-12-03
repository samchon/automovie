import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHipJoints } from "../../posture/internal/hipJoints";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { prepareWalkLegHeelRise } from "./walkLeg";
import { WALK_LEG_ROCKER } from "./walkLeg";
import { humanFootRoll } from "../../posture/internal/humanFootRoll";
import { prepareHumanFootPivotPlacement } from "../../posture/internal/humanFootPivot";
import { humanFootHeadingPitch } from "../../posture/internal/humanFootHeadingPitch";
import type { IHumanFootHeadingPitch } from "../../posture/internal/IHumanFootHeadingPitch";

/*
 * Keep the forefoot on its authored path as the heel rises within the ankle's
 * range.
 * Parameter body: The performer's foot surface and measured leg segments.
 * Parameter side: The foot taking the step.
 * Returns: The posture with a ranged heel and reciprocal toe extension, by the
 * lowered, balanced posture with the stepping leg's ankle goal; the available
 * ankle dorsiflexion in degrees, by default the unloaded limit; and the pitch
 * the rule reaches here, solved in preparation (`rangeSteppingFoot.pitch`),
 * searched here when absent.
 */
export function prepareRangeSteppingFoot(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
  dorsal?: number,
  solved?: number,
) => IAutoMovieMotionHumanPosture {
  const step: (posture: IAutoMovieMotionHumanPosture) => IStep = prepareStep(
    body,
    side,
  );
  const rise: ReturnType<typeof prepareWalkLegHeelRise> =
    prepareWalkLegHeelRise(body, side);
  const hip: ReturnType<typeof prepareHip> = prepareHip(body, side);
  const fields: ISide = prepareSide(side);
  const pivot: ReturnType<typeof prepareHumanFootPivotPlacement> =
    prepareHumanFootPivotPlacement(body, side, {
      type: "socket",
      socket: "mtp",
    });
  return (posture, dorsal, solved) => {
    const { goal, placement, direction, forefoot }: IStep = step(posture);
    const pitch: number =
      solved ??
      rise(
        forefoot,
        direction.heading,
        WALK_LEG_ROCKER,
        dorsal,
      )(hip(posture), direction.pitch);
    if (pitch === direction.pitch) return posture;
    const foot: IAutoMovieMotionHumanFoot.IPlacement = pivot(
      forefoot,
      direction.heading,
      pitch,
      0,
      humanFootRoll(placement.rotation),
    );
    const toes: readonly [number, number, number] = fields.toes(posture) ?? [
      0, 0, 0,
    ];
    const extended: readonly [number, number, number] = [
      toes[0] + direction.pitch - pitch,
      toes[1],
      toes[2],
    ];
    const leg: IAutoMovieHumanLimbGoal = {
      ...goal,
      point: foot.ankle,
      rotation: foot.rotation,
    };
    return fields.written(posture, extended, leg);
  };
}

/*
 * The heel-rise pitch a stepping foot's rule reaches, for a trajectory of it.
 */

/*
 * A stepping foot on a posture.
 */
interface IStep {
  goal: IAutoMovieHumanLimbGoal;
  placement: IAutoMovieMotionHumanFoot.IPlacement;
  direction: IHumanFootHeadingPitch;
  forefoot: IAutoMovieVector3;
}

/*
 * The stepping foot's goal, its heading and pitch, and its toes' joint, world
 * metres.
 */
function prepareStep(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IStep {
  const point: (
    foot: IAutoMovieMotionHumanFoot.IPlacement,
  ) => IAutoMovieVector3 = prepareHumanFootPoint(body, side, "mtp")();
  const { leg }: ISide = prepareSide(side);
  return (posture) => {
    const goal: IAutoMovieHumanLimbGoal = leg(posture)!;
    const placement: IAutoMovieMotionHumanFoot.IPlacement = {
      ankle: goal.point,
      rotation: goal.rotation!,
    };
    return {
      goal,
      placement,
      direction: humanFootHeadingPitch(placement.rotation),
      forefoot: point(placement),
    };
  };
}

/*
 * One side's fields of a posture.
 */
interface ISide {
  leg: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieHumanLimbGoal | undefined;
  toes: (
    posture: IAutoMovieMotionHumanPosture,
  ) => readonly [number, number, number] | undefined;
  hip: (hips: ReturnType<ReturnType<typeof prepareHipJoints>>) => IAutoMovieVector3;
  written: (
    posture: IAutoMovieMotionHumanPosture,
    toes: readonly [number, number, number],
    leg: IAutoMovieHumanLimbGoal,
  ) => IAutoMovieMotionHumanPosture;
}

function prepareSide(side: AutoMovieHumanSide): ISide {
  return side === "left"
    ? {
        leg: (posture) => posture.limbs.leftLeg,
        toes: (posture) => posture.joints.leftToes,
        hip: (hips) => hips.left,
        written: (posture, toes, leg) => ({
          ...posture,
          joints: { ...posture.joints, leftToes: toes },
          limbs: { ...posture.limbs, leftLeg: leg },
        }),
      }
    : {
        leg: (posture) => posture.limbs.rightLeg,
        toes: (posture) => posture.joints.rightToes,
        hip: (hips) => hips.right,
        written: (posture, toes, leg) => ({
          ...posture,
          joints: { ...posture.joints, rightToes: toes },
          limbs: { ...posture.limbs, rightLeg: leg },
        }),
      };
}

/*
 * The stepping leg's hip joint on a posture, world metres.
 */
function prepareHip(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const { hip }: ISide = prepareSide(side);
  const hipsOf: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
  return (posture) =>
    hip(
      hipsOf(
        posture.root,
        humanPostureHeading(posture),
        posture.joints.hips,
      ),
    );
}

/*
 * The pitch the stepping foot's heel rises to under its hip on a posture
 * (`walkLeg.heelRise`, a search): what a trajectory solved at knots keeps, so a
 * read passes it to `rangeSteppingFoot` and searches nothing.
 * Parameter body: The body.
 * Parameter side: The stepping foot.
 * Returns: The pitch, degrees, negative toes down, by the posture whose leg
 * goal is the stepping foot and the ankle's dorsal limit, degrees, an unloaded
 * foot's when absent.
 */
export function prepareRangeSteppingFootPitch(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture, dorsal?: number) => number {
  const step: (posture: IAutoMovieMotionHumanPosture) => IStep = prepareStep(
    body,
    side,
  );
  const rise: ReturnType<typeof prepareWalkLegHeelRise> =
    prepareWalkLegHeelRise(body, side);
  const hip: ReturnType<typeof prepareHip> = prepareHip(body, side);
  return (posture, dorsal) => {
    const { direction, forefoot }: IStep = step(posture);
    return rise(
      forefoot,
      direction.heading,
      WALK_LEG_ROCKER,
      dorsal,
    )(hip(posture), direction.pitch);
  };
}
