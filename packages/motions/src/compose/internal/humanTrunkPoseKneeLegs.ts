import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTrunk,
  IAutoMoviePoseResolution,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hipJoints } from "../../posture/internal/hipJoints";
import { lowerHumanPosture } from "../../posture/internal/lowerHumanPosture";
import { humanLegGoal } from "./AutoMovieMotionHumanLeg";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";
import type { IHumanTrunkPoseKneeScope } from "./IHumanTrunkPoseKneeScope";
import type { IHumanTrunkPoseKneeShares } from "./IHumanTrunkPoseKneeShares";
import type { HumanTrunkPoseKneeAtShare } from "./HumanTrunkPoseKneeAtShare";
import { humanFramePoint } from "../../posture/internal/HumanFrame";
import { humanFrameTurn } from "../../posture/internal/HumanFrame";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { humanFootPivot } from "../../posture/internal/humanFootPivot";
import { HUMAN_TRUNK_POSE_RHYTHM } from "./HUMAN_TRUNK_POSE_RHYTHM";
import { humanTrunkPoseIncline } from "./humanTrunkPoseIncline";
import { humanTrunkPosePelvisLimit } from "./humanTrunkPosePelvisLimit";
import { humanTrunkPoseTip } from "./humanTrunkPoseTip";
import { humanTrunkPoseFooting } from "./humanTrunkPoseFooting";
import { humanTrunkPoseAddInclination } from "./humanTrunkPoseAddInclination";

/*
 * A forward trunk inclination whose pelvis keeps its own time: the pelvis
 * takes the rhythm's share of the whole inclination by its own share of the
 * movement, within the room the legs leave it, and the spine takes the rest
 * by the movement's share, plus whatever the pelvis's room turns away. With
 * equal shares it is `incline` of the inclination at that share. A backward
 * inclination is the pelvis alone, by the movement's share.
 * Parameter joints: The posture's joints.
 * Parameter inclination: The trunk's forward inclination at the movement's
 * end, degrees.
 * Parameter pelvisShare: The pelvis's share of its own movement, 0 to 1.
 * Parameter spineShare: The movement's share, 0 to 1, which the spine keeps.
 * Parameter pelvisLimit: The most the pelvis may take now, degrees.
 * Returns: The pelvis pitch, degrees, and the joints with the flexion added.
 */
function humanTrunkPoseInclineLed(
  joints: IAutoMovieMotionHumanPosture["joints"],
  inclination: number,
  pelvisShare: number,
  spineShare: number,
  pelvisLimit: number = Infinity,
): IAutoMovieMotionHumanTrunk.IInclineResult {
  if (inclination <= 0)
    return humanTrunkPoseIncline(joints, inclination * spineShare, pelvisLimit);
  const whole: number = HUMAN_TRUNK_POSE_RHYTHM.pelvis * inclination;
  const wanted: number = whole * pelvisShare;
  const pelvis: number = Math.max(0, Math.min(wanted, pelvisLimit));
  const spine: number =
    (inclination - whole) * spineShare + (wanted - pelvis);
  const out: IAutoMovieMotionHumanPosture["joints"] = { ...joints };
  const share: number = HUMAN_TRUNK_POSE_RHYTHM.lumbar / (HUMAN_TRUNK_POSE_RHYTHM.lumbar + HUMAN_TRUNK_POSE_RHYTHM.thorax);
  humanTrunkPoseAddInclination(out, "spine", share, spine);
  humanTrunkPoseAddInclination(out, "chest", 1 - share, spine);
  return { pitch: pelvis, joints: out };
}

/*
 * A knee crouch's legs at the shares of its movement: the shank's tilt by
 * the ankle's share and the knee's flexion by the knee's, the thigh taking
 * the knee's flexion less the shank's tilt, the heel risen about the toes'
 * joint by what the ankle's range leaves, the feet pivoted there, the hip
 * joints over each ankle from the leg's two lengths, and the trunk inclined
 * on the moved root with the pelvis on its own share (`inclineLed`) and
 * tipped.
 * Parameter scope: What the legs are read from.
 * Returns: The posture at the shares for each inclination at the lowest pose.
 */
export function humanTrunkPoseKneeLegs(scope: IHumanTrunkPoseKneeScope): HumanTrunkPoseKneeAtShare {
  const {
    body,
    yaw,
    heel,
    dorsiflexion,
    shankTilt,
    thighTilt,
    standing,
  }: IHumanTrunkPoseKneeScope = scope;
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  // The shank tilts by the ankle's share, so the ankle never passes the
  // crouching ankle: it takes the shank's tilt until it reaches it, and the
  // heel rises about the toes' joint by the rest.
  function lift(ankle: number): number {
    return Math.max(0, shankTilt * ankle - dorsiflexion);
  }
  const heading: IAutoMovieQuaternion = humanFrameTurn(yaw);
  const sockets: Record<AutoMovieHumanSide, IAutoMovieVector3> | undefined =
    heel === 0
      ? undefined
      : {
          left: humanFootOffset(body, "left", "mtp"),
          right: humanFootOffset(body, "right", "mtp"),
        };

  // A leg held by joint angles alone has no goal to read its foot from: its
  // foot is planted where the posture at the window's opening puts it.
  // The feet at the ankle's share: each pivots about its toes' joint by the
  // heel's lift there.
  function placements(
    posture: IAutoMovieMotionHumanPosture,
    ankle: number,
  ): Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> {
    function foot(
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanFoot.IPlacement {
      const goal: IAutoMovieHumanLimbGoal | undefined =
        posture.limbs[`${side}Leg`];
      const flat: IAutoMovieMotionHumanFoot.IPlacement =
        goal === undefined
          ? humanTrunkPoseFooting(body, standing)[side]
          : { ankle: goal.point, rotation: goal.rotation ?? heading };
      const socket: IAutoMovieVector3 | undefined = sockets?.[side];
      return socket === undefined
        ? flat
        : humanFootPivot(
            body,
            side,
            { type: "offset", offset: socket },
            AutoMovieEngineVector3.add(
              flat.ankle,
              AutoMovieEngineQuaternion.rotateVector(flat.rotation, socket),
            ),
            humanFootHeading(flat.rotation),
            -lift(ankle),
          );
    }
    return { left: foot("left"), right: foot("right") };
  }
  function feet(
    posture: IAutoMovieMotionHumanPosture,
    placed: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
  ): IAutoMovieMotionHumanPosture["limbs"] {
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
      ...posture.limbs,
    };
    for (const side of ["left", "right"] as const)
      limbs[`${side}Leg`] = humanLegGoal(
        body,
        posture,
        side,
        placed[side],
        true,
      );
    return limbs;
  }

  // The hip joints over each ankle at the shares, from the leg's two
  // lengths at their tilts, averaged over the two legs: the shank's by the
  // ankle's share, the thigh's the knee's flexion by the knee's share less
  // the shank's. The standing legs stand a little off the straight vertical
  // leg this places at the start; that difference is carried in by the
  // knee's share, so the root starts where the standing posture puts it and
  // ends where the leg's geometry does.
  const forward: IAutoMovieVector3 = humanFramePoint(
    { origin: { x: 0, y: 0, z: 0 }, yaw },
    { x: 0, y: 0, z: 1 },
  );
  function rad(deg: number): number {
    return (deg * Math.PI) / 180;
  }
  const joints: Record<AutoMovieHumanSide, IAutoMovieVector3> = hipJoints(
    body,
    standing.root,
    heading,
  );
  function over(
    shares: IHumanTrunkPoseKneeShares,
    placed: Record<
      AutoMovieHumanSide,
      IAutoMovieMotionHumanFoot.IPlacement
    > = placements(standing, shares.ankle),
  ): IAutoMovieVector3 {
    const shank: number = rad(shankTilt * shares.ankle);
    const thigh: number = rad(
      Math.max(
        0,
        (shankTilt + thighTilt) * shares.knee - shankTilt * shares.ankle,
      ),
    );
    const vertical: IAutoMovieVector3 = {
      x: 0,
      y: m.shank * Math.cos(shank) + m.thigh * Math.cos(thigh),
      z: 0,
    };
    const horizontal: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      forward,
      m.shank * Math.sin(shank) - m.thigh * Math.sin(thigh),
    );
    let out: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const side of ["left", "right"] as const) {
      const hip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(placed[side].ankle, vertical),
        horizontal,
      );
      out = AutoMovieEngineVector3.add(
        out,
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.subtract(hip, joints[side]),
          0.5,
        ),
      );
    }
    return out;
  }
  const start: IAutoMovieVector3 = over({ knee: 0, ankle: 0, pelvis: 0 });
  function move(
    shares: IHumanTrunkPoseKneeShares,
    placed?: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.subtract(over(shares, placed), start),
      AutoMovieEngineVector3.scale(start, shares.knee),
    );
  }

  // Bind fixed raw geometry for one set of shares; every inclination still
  // tips the trunk and writes actual current-root knee goals.
  return (
    posture: IAutoMovieMotionHumanPosture,
    shares: IHumanTrunkPoseKneeShares,
  ): ((
    inclination: number,
    resolution?: IAutoMoviePoseResolution.ISource,
  ) => IAutoMovieMotionHumanPosture) => {
    // Moving and tipping the root leave these raw leg goals unchanged.
    // Share only their current placements, rebuilding the actual knees
    // below.
    const placed: Record<
      AutoMovieHumanSide,
      IAutoMovieMotionHumanFoot.IPlacement
    > = placements(posture, shares.ankle);
    const moved: IAutoMovieMotionHumanPosture = {
      ...posture,
      root: AutoMovieEngineVector3.add(
        posture.root,
        move(shares, posture === standing ? placed : undefined),
      ),
    };
    const limit: number = humanTrunkPosePelvisLimit(body, moved.root, yaw, {
      left: placed.left.ankle,
      right: placed.right.ankle,
    });
    return (
      inclination: number,
      resolution?: IAutoMoviePoseResolution.ISource,
    ): IAutoMovieMotionHumanPosture => {
      const inclined: IAutoMovieMotionHumanTrunk.IInclineResult = humanTrunkPoseInclineLed(
        moved.joints,
        inclination,
        shares.pelvis,
        shares.knee,
        limit,
      );
      const tipped: IAutoMovieMotionHumanPosture = humanTrunkPoseTip(
        body,
        { ...moved, joints: inclined.joints },
        inclined.pitch,
        0,
      );
      const toes: readonly [number, number, number] = [
        heel === 0 ? 0 : lift(shares.ankle),
        0,
        0,
      ];
      return lowerHumanPosture(
        body,
        {
          ...tipped,
          joints:
            heel === 0
              ? tipped.joints
              : { ...tipped.joints, leftToes: toes, rightToes: [...toes] },
          limbs: feet(tipped, placed),
        },
        undefined,
        resolution,
      );
    };
  };
}
