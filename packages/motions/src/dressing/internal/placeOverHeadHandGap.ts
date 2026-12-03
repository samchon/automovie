import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuditTangleModel } from "../../audit/internal/AutoMovieMotionHumanAuditTangleModel";
import { prepareHumanArmTargetGoal } from "../../compose/internal/prepareHumanArmTargetGoal";
import { prepareHumanHandFingers } from "../../compose/internal/prepareHumanHandFingers";
import {
  prepareAssembleHumanPosture,
} from "../../posture/internal/prepareAssembleHumanPosture";
import { prepareHumanColliderPlacement } from "../../posture/internal/prepareHumanColliderPlacement";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { HumanWornItem } from "./HumanWornItem";
import type { placeOverHeadPath } from "./placeOverHeadPath";

/*
 * Clearance of both grip shapes against the recipient's upper body.
 */
export function placeOverHeadHandGap(
  props: placeOverHeadHandGap.IProps,
): placeOverHeadPath.IHandGap {
  const { body, partner, side, other }: placeOverHeadHandGap.IProps = props;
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
  const carried: readonly IAutoMovieVector3[] = holding.map((point) =>
    HumanWornItem.point(heldAt, point),
  );
  const assisted: readonly IAutoMovieVector3[] = [
    ...carried,
    ...grasping.map((point) => HumanWornItem.point(assistedAt, point)),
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
  ): placeOverHeadPath.ISweep {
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

/*
 * The two grip poses and the partner at the start of the action.
 */
export namespace placeOverHeadHandGap {
  /*
   * A grip target on a candidate loop frame.
   */
  export type Target = (
    frame: IAutoMovieRigidTransform,
  ) => IAutoMovieMotionHumanArmTarget.ITarget;

  /*
   * The grip witnesses on the dresser and the recipient's authored frame.
   */
  export interface IProps {
    body: IAutoMovieMotionHumanBody;
    shapes: readonly IAutoMoviePhysicalShape[];
    wear: IAutoMovieVector3;
    posture: IAutoMovieMotionHumanPosture;
    pose: IAutoMovieResolvedBones;
    side: AutoMovieHumanSide;
    other: AutoMovieHumanSide;
    holding: Target;
    grasping: Target;
    assistingFromEntry?: true;
    assistingFingers?: IAutoMovieMotionHumanPosture["joints"];
    partner: IPropsPartner;
  }

  /** The `partner` of `IProps`. */
  export interface IPropsPartner {
    body: IAutoMovieMotionHumanBody;
    bones: IAutoMovieResolvedBones;
  }
}

/*
 * Roundoff in locating the wear socket on an adjoining collider surface.
 */
const SHAPE_ROUNDING: number = 1e-9;

/*
 * Prepared witnesses are read in the frame of the loop or the wrist.
 */
function nearest(
  points: readonly IAutoMovieVector3[],
  frame: IAutoMovieRigidTransform,
  distances: readonly IShapeReading[],
): number {
  let result: number = Infinity;
  for (const point of points) {
    const at: IAutoMovieVector3 = HumanWornItem.point(frame, point);
    for (const { min, max, distance } of distances) {
      // Godot culls shape casts with world boxes before solving contacts. Here
      // the largest signed face distance bounds the shape's signed distance,
      // even inside its box. Keep the exact query near every tie.
      const lower: number = Math.max(
        min.x - at.x,
        at.x - max.x,
        min.y - at.y,
        at.y - max.y,
        min.z - at.z,
        at.z - max.z,
      );
      if (lower > result + Math.abs(result) * BOUND_ROUNDING) continue;
      result = Math.min(result, distance(at, at));
    }
  }
  return result;
}

/** Account for the rounding of bounds, rigid transforms and exact distances. */
const BOUND_ROUNDING: number = 32 * Number.EPSILON;

/** Prepare the enclosing world box and the exact reader for one fixed shape. */
function prepareShape(
  pose: IAutoMovieRigidTransform,
  shape: IAutoMoviePhysicalShape,
): IShapeReading {
  const { min, max } = AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(
    pose,
  );
  const padding: number =
    BOUND_ROUNDING *
    Math.max(
      1,
      Math.abs(min.x),
      Math.abs(min.y),
      Math.abs(min.z),
      Math.abs(max.x),
      Math.abs(max.y),
      Math.abs(max.z),
    );
  return {
    min: { x: min.x - padding, y: min.y - padding, z: min.z - padding },
    max: { x: max.x + padding, y: max.y + padding, z: max.z + padding },
    distance: AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape)(
      pose,
    ),
  };
}

/*
 * The local frame on which the two rigid grasps are laid.
 */
const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieEngineQuaternion.identity(),
};

/*
 * The partner-facing colliders bordering the loop's descent past the neck.
 */
const SHOULDERS: readonly AutoMovieHumanoidBone[] = [
  "chest",
  "upperChest",
  "leftShoulder",
  "rightShoulder",
  "leftUpperArm",
  "rightUpperArm",
];

/*
 * The head, neck and shoulders that bracket the whole descent.
 */
const UPPER: readonly AutoMovieHumanoidBone[] = [...SHOULDERS, "neck", "head"];

/*
 * The tangle model's own hand and digit probes in the wrist's frame.
 */
function probes(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  name: "leftHand" | "rightHand",
  hand: number,
): IAutoMovieVector3[] {
  const wrist: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.bone(
    bones[hand]!,
  );
  const relative = AutoMovieEngineRigidTransform.prepareRelative(wrist);
  return prepareHumanColliderPlacement(body)(bones).flatMap(
    (
      part: IAutoMovieMotionHumanColliders.IPlaced,
      i: number,
    ): IAutoMovieVector3[] => {
      if (AutoMovieMotionHumanAuditTangleModel.group(part.bone) !== name)
        return [];
      const local: IAutoMovieRigidTransform = relative(part.pose);
      const model: IAutoMovieMotionHumanAuditTangleModel.IPart =
        body.tangle.parts[i]!;
      return model.probes.map(
        (point: IAutoMovieVector3): IAutoMovieVector3 =>
          HumanWornItem.point(local, point),
      );
    },
  );
}

/*
 * One grip shape: its bounds at the loop's own frame, whether it clasps the wear
 * socket and its prepared distance to each shape of the partner's upper body.
 */
interface IGripPart {
  bounds: IAutoMoviePhysicalShapeBounds.IResult;
  clasp: boolean;
  obstacles: IObstacle[];
}

/*
 * One shape of the partner's upper body as a grip shape meets it: whether its
 * piece is the neck, its parent pose and the prepared distance.
 */
interface IObstacle {
  neck: boolean;
  pose: IAutoMovieRigidTransform;
  distance: (
    poseA: IAutoMovieRigidTransform,
    poseB: IAutoMovieRigidTransform,
  ) => number;
}

/*
 * The conservative world bounds and exact signed distance for one shape.
 */
interface IShapeReading {
  min: IAutoMovieVector3;
  max: IAutoMovieVector3;
  distance: AutoMovieEnginePhysics.ISegmentDistance;
}
