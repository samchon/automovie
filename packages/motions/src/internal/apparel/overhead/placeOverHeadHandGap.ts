import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmTargetGoal } from "../../arm-targeting/prepareHumanArmTargetGoal";
import {
  prepareAssembleHumanPosture,
} from "../../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareHumanCollidersPlaced } from "../../collider-placement/prepareHumanCollidersPlaced";
import { prepareHumanHandFingers } from "../../hand-kinematics/prepareHumanHandFingers";
import { ORIGIN } from "../../reference-frames/ORIGIN";
import type { IOverheadHandGap } from "./IOverheadHandGap";
import type { IOverheadHandGapProps } from "./IOverheadHandGapProps";
import type { IOverheadSweep } from "./IOverheadSweep";
import type { IGripPart } from "./place-over-head-hand-gap/IGripPart";
import type { IObstacle } from "./place-over-head-hand-gap/IObstacle";
import type { IShapeReading } from "./place-over-head-hand-gap/IShapeReading";
import { SHAPE_ROUNDING } from "./place-over-head-hand-gap/SHAPE_ROUNDING";
import { SHOULDERS } from "./place-over-head-hand-gap/SHOULDERS";
import { UPPER } from "./place-over-head-hand-gap/UPPER";
import { nearest } from "./place-over-head-hand-gap/nearest";
import { prepareShape } from "./place-over-head-hand-gap/prepareShape";
import { probes } from "./place-over-head-hand-gap/probes";

/**
 * Clearance of both grip shapes against the recipient's upper body.
 */
export function placeOverHeadHandGap(
  props: IOverheadHandGapProps,
): IOverheadHandGap {
  const { body, partner, side, other }: IOverheadHandGapProps = props;
  const otherBones: IAutoMovieResolvedBones = props.assistingFromEntry === true
    ? props.pose
    : preparePoseBones(body)(
        prepareAssembleHumanPosture(body)({
          ...props.posture,
          limbs: {},
          joints: {
            ...props.posture.joints,
            ...(props.assistingFingers ??
              prepareHumanHandFingers(other, "relaxed", 0)(1)),
          },
        }).pose,
      );
  const holding: readonly IAutoMovieVector3[] = probes(
    body,
    props.pose,
    side === "left" ? "leftHand" : "rightHand",
    side === "left"
      ? AutoMovieEngineBoneIndex.leftHand
      : AutoMovieEngineBoneIndex.rightHand,
  );
  const grasping: readonly IAutoMovieVector3[] = probes(
    body,
    otherBones,
    other === "left" ? "leftHand" : "rightHand",
    other === "left"
      ? AutoMovieEngineBoneIndex.leftHand
      : AutoMovieEngineBoneIndex.rightHand,
  );
  const holdGoal: ReturnType<typeof prepareHumanArmTargetGoal> =
    prepareHumanArmTargetGoal(body, side);
  const graspGoal: ReturnType<typeof prepareHumanArmTargetGoal> =
    prepareHumanArmTargetGoal(body, other);
  const upper: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
    prepareHumanCollidersPlaced(partner.body, UPPER)(partner.bones);
  const shapes: readonly IAutoMoviePhysicalShape[] = props.shapes;
  const shoulders: IShapeReading[] = [];
  const clear: IShapeReading[] = [];
  for (const part of upper) {
    const atShoulder: boolean = SHOULDERS.includes(part.bone);
    if (!atShoulder && shapes.length === 0) continue;
    for (const shape of part.shapes) {
      const reading: IShapeReading = prepareShape(part.pose, shape);
      if (atShoulder) shoulders.push(reading);
      if (shapes.length !== 0) clear.push(reading);
    }
  }
  function shoulderGap(frame: IAutoMovieRigidTransform): number {
    return Math.min(
      nearest(holding, wrist(holdGoal, props.holding(frame)), shoulders),
      nearest(grasping, wrist(graspGoal, props.grasping(frame)), shoulders),
    );
  }
  if (shapes.length === 0) return { shoulders: shoulderGap };
  const heldAt: IAutoMovieRigidTransform = wrist(
    holdGoal,
    props.holding(ORIGIN),
  );
  const assistedAt: IAutoMovieRigidTransform = wrist(
    graspGoal,
    props.grasping(ORIGIN),
  );
  const carried: readonly IAutoMovieVector3[] = holding.map(
    AutoMovieEngineRigidTransform.preparePoint(heldAt),
  );
  const assisted: readonly IAutoMovieVector3[] = [
    ...carried,
    ...grasping.map(AutoMovieEngineRigidTransform.preparePoint(assistedAt)),
  ];
  // Each grip shape's bounds and whether it clasps the wear socket, with its
  // distance to each of the partner's shapes prepared once, in their order.
  const parts: IGripPart[] = shapes.map(
    (shape: IAutoMoviePhysicalShape): IGripPart => ({
      bounds: AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(ORIGIN),
      clasp:
        AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape)(ORIGIN)(props.wear, props.wear) <= SHAPE_ROUNDING,
      obstacles: upper.flatMap(
        (part: IAutoMovieMotionHumanColliders.IPlaced): IObstacle[] =>
          part.shapes.map(
            (obstacle: IAutoMoviePhysicalShape): IObstacle => ({
              neck: part.bone === "neck",
              pose: part.pose,
              distance: AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
                shape,
                obstacle,
              ),
            }),
          ),
      ),
    }),
  );
  return {
    shoulders: shoulderGap,
    sweeps: {
      assisted: sweep(assisted, false),
      carried: sweep(carried, true),
      approaching: sweep(carried, false),
      seating: sweep(assisted, true),
    },
  };

  function wrist(
    goal: ReturnType<typeof prepareHumanArmTargetGoal>,
    target: IAutoMovieMotionHumanArmTarget.ITarget,
  ): IAutoMovieRigidTransform {
    return {
      position: goal(target).point,
      rotation: target.rotation,
    };
  }

  function sweep(
    points: readonly IAutoMovieVector3[],
    seat: boolean,
  ): IOverheadSweep {
    return {
      gap: (frame: IAutoMovieRigidTransform): number => {
        let gap: number = nearest(points, frame, clear);
        if (gap < AutoMovieEngineFilmTolerance.SELF) return gap;
        for (const { clasp, obstacles } of parts)
          for (const obstacle of obstacles) {
            // Only the pieces at the named wear site may meet the neck.
            if (seat && clasp && obstacle.neck) continue;
            gap = Math.min(
              gap,
              AutoMovieEngineFilmTolerance.SELF +
                obstacle.distance(frame, obstacle.pose),
            );
          }
        return gap;
      },
      radius: (pivot: IAutoMovieVector3): number =>
        Math.max(
          ...points.map((p): number =>
            AutoMovieEngineVector3.distance(p, pivot),
          ),
          ...parts.map(({ bounds: { min, max } }): number =>
            Math.hypot(
              Math.max(Math.abs(min.x - pivot.x), Math.abs(max.x - pivot.x)),
              Math.max(Math.abs(min.y - pivot.y), Math.abs(max.y - pivot.y)),
              Math.max(Math.abs(min.z - pivot.z), Math.abs(max.z - pivot.z)),
            ),
          ),
        ),
    };
  }
}
