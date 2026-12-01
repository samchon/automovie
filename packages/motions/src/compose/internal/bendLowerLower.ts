import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTrunk,
  IAutoMoviePoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hipJoints } from "../../posture/internal/hipJoints";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { lowerHumanPosture } from "../../posture/internal/lowerHumanPosture";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { humanTrunkPoseIncline } from "./humanTrunkPoseIncline";
import { humanTrunkPosePelvisLimit } from "./humanTrunkPosePelvisLimit";
import { humanFramePoint } from "../../posture/internal/humanFramePoint";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { humanFootPivot } from "../../posture/internal/humanFootPivot";
import { BEND_LOWER_HEEL } from "./BEND_LOWER_HEEL";
import type { BendLowerStrategy } from "./BendLowerStrategy";
import { bendLowerHipDrop } from "./bendLowerHipDrop";
import { bendLowerRetreat } from "./bendLowerRetreat";
import { bendLowerStoopReach } from "./bendLowerStoopReach";
import type { IBendLowerStrategyGeometry } from "./IBendLowerStrategyGeometry";

/*
 * A standing posture lowered by a strategy: the hips dropped by a share of
 * the strategy's drop and moved back along its key, the trunk pitched, the
 * planted legs re-solved by their unchanged goals. Evaluates the current
 * pivots and trunk against that second's actual stance.
 * Parameter body: The body.
 * Parameter posture: The standing posture.
 * Parameter strategy: The strategy.
 * Parameter pitch: Trunk inclination, degrees, shared by the lumbopelvic rhythm.
 * Parameter share: How far down, 0 to 1.
 * Parameter back: How far the hips move back, metres.
 * Parameter resolution: Optional exact FK source borrowed only by this call's
 * actual raw-pelvis hip observation; this lowering operation performs no
 * ROM projection.
 * Parameter fixed: The strategy geometry a prepared caller solved once.
 * Parameter lowerPlanted: The planted-leg lowering a prepared caller bound once.
 * Returns: The lowered posture.
 */
export function bendLowerLower(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  strategy: BendLowerStrategy,
  pitch: number,
  share: number,
  back: number,
  resolution?: IAutoMoviePoseResolution.ISource,
  lateral: number = 0,
  fixed?: IBendLowerStrategyGeometry,
  lowerPlanted?: (
    posture: IAutoMovieMotionHumanPosture,
    resolution?: IAutoMoviePoseResolution.ISource,
  ) => IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPosture {
  if (share <= 0 && pitch === 0 && back === 0) return posture;
  const hips: IAutoMovieVector3 = body.rest.get("hips")!;
  const drop: number = (fixed?.drop ?? bendLowerHipDrop(body, strategy)) * share;
  // The same two links that set the hip height also set its sagittal
  // position over the planted ankle. Without the horizontal component
  // a squat asks its shank to tip farther forward than its ankle allows.
  const backAtDepth: number = fixed?.retreat ?? bendLowerRetreat(body, strategy);
  const frame: IAutoMovieMotionHumanFrame = {
    origin: posture.root,
    yaw: posture.yaw,
  };
  const goal: IAutoMovieVector3 = humanFramePoint(frame, {
    x: hips.x,
    y: hips.y - drop,
    z: hips.z - back - share * backAtDepth,
  });
  const level: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    goal,
    humanFramePoint(
      { origin: { x: 0, y: 0, z: 0 }, yaw: posture.yaw },
      hips,
    ),
  );
  // A squat deeper than the ankles' 20 degree dorsiflexion range lets the
  // heels rise, each foot turning about its toes' joint, the contact its
  // goal names (provisional heel lift).
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
  const heel: number = BEND_LOWER_HEEL[strategy] * share;
  if (heel > 0)
    for (const leg of ["leftLeg", "rightLeg"] as const) {
      const goal0: IAutoMovieHumanLimbGoal | undefined = posture.limbs[leg];
      if (goal0 === undefined || goal0.rotation === undefined) continue;
      const side: AutoMovieHumanSide = leg === "leftLeg" ? "left" : "right";
      const flat: IAutoMovieMotionHumanFoot.IPlacement = {
        ankle: goal0.point,
        rotation: goal0.rotation,
      };
      const lifted: IAutoMovieMotionHumanFoot.IPlacement = humanFootPivot(
        body,
        side,
        { type: "socket", socket: "mtp" },
        prepareHumanFootPoint(body, side, "mtp")(flat),
        humanFootHeading(goal0.rotation),
        -heel,
      );
      limbs[leg] = {
        ...goal0,
        point: lifted.ankle,
        rotation: lifted.rotation,
        contact: humanFootOffset(body, side, "mtp"),
      };
    }

  // The pelvis tilts by what the hips leave it over the ankles as the legs
  // will hold them: a lifted heel raises its ankle and folds the thigh
  // further, so the limit is read after the lift.
  const tilt: IAutoMovieMotionHumanTrunk.IInclineResult = humanTrunkPoseIncline(
    posture.joints,
    pitch,
    humanTrunkPosePelvisLimit(body, level, posture.yaw, {
      left: limbs.leftLeg!.point,
      right: limbs.rightLeg!.point,
    }),
  );
  const tipped: IAutoMovieMotionHumanPosture = {
    ...posture,
    pitch: posture.pitch + tilt.pitch,
  };
  const joints: IAutoMovieMotionHumanPosture["joints"] =
    lateral === 0 ? tilt.joints : { ...tilt.joints };
  if (lateral !== 0) {
    // The lumbar and thoracic sections share the frontal inclination as
    // in a unilateral carry. Preserve each section's flexion and twist.
    for (const bone of ["spine", "chest"] as const) {
      const angles: NonNullable<IAutoMovieMotionHumanPosture["joints"]["spine"]> = joints[bone] ?? [
        0, 0, 0,
      ];
      joints[bone] = [
        angles[0],
        angles[1] + (lateral * share) / 2,
        angles[2],
      ];
    }
  }

  // With the heels up the toes bend at their joints and stay flat on the floor.
  const toes: IAutoMovieMotionHumanPosture["joints"] =
    heel > 0 ? { leftToes: [heel, 0, 0], rightToes: [heel, 0, 0] } : {};
  let placed: IAutoMovieMotionHumanPosture = {
    ...tipped,
    joints: { ...joints, ...toes },
    limbs,
    root: AutoMovieEngineVector3.subtract(
      goal,
      AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading(tipped),
        hips,
      ),
    ),
  };
  if (strategy === "stoop" && share > 0) {
    // The horizontal retreat also changes hip-to-ankle length. Recover
    // the key's knee height from the actual planted ankle. The length
    // between these keys starts at the standing leg's displayed length.
    const read: IAutoMoviePoseResolution.Getter =
      prepareHumanPoseResolution(resolution);
    const standing: Record<AutoMovieHumanSide, IAutoMovieVector3> = hipJoints(
      body,
      posture.root,
      humanPostureHeading(posture),
      posture.joints.hips,
      read(),
    );
    const lowered: Record<AutoMovieHumanSide, IAutoMovieVector3> = hipJoints(
      body,
      placed.root,
      humanPostureHeading(placed),
      placed.joints.hips,
      read(),
    );
    const deepest: number = fixed?.deepest ?? bendLowerStoopReach(body);
    const drop: number = Math.min(
      ...(["left", "right"] as const).map(
        (side: AutoMovieHumanSide): number => {
          const ankle: IAutoMovieVector3 = limbs[`${side}Leg`]!.point;
          const from: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            standing[side],
            ankle,
          );
          const current: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            lowered[side],
            ankle,
          );
          const initial: number = AutoMovieEngineVector3.dot(from, from);
          const height: number =
            initial +
            (deepest - initial) * share -
            current.x * current.x -
            current.z * current.z;
          return height < 0 ? -Infinity : current.y - Math.sqrt(height);
        },
      ),
    );
    if (drop > -Infinity)
      placed = {
        ...placed,
        root: { ...placed.root, y: placed.root.y - drop },
      };
  }
  return lowerPlanted === undefined
    ? lowerHumanPosture(body, placed, undefined, resolution)
    : lowerPlanted(placed, resolution);
}
