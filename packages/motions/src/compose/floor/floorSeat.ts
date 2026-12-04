import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { HumanHand } from "../../posture/internal/HumanHand";
import type { IHumanFramePrepared } from "../../posture/internal/IHumanFramePrepared";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { prepareHumanFrame } from "../../posture/internal/prepareHumanFrame";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

export namespace floorSeat {
  /*
   * The legs of a body seated on the floor with them folded: crossed in front of
   * it (tailor sitting), or both folded to its right with the knees to its left
   * and a hand on the floor at its left (side sitting).
   *
   * A folded leg is not a set of joint angles here but a place for its ankle on
   * the floor and a point its knee bends toward, which the leg solve meets inside
   * the hip's range: the thigh spreads by turning out as it flexes. Places are in
   * the pelvis's own frame on the floor, from the point under the middle of the
   * hip joints, in thigh lengths (`CROSSED`, `SIDE`, all provisional: no measured
   * foot placement of floor sitting was read; Hemmerich et al. 2006, J Orthop Res
   * 24:770, measure the knee of cross-legged sitting near 130 to 150 degrees of
   * flexion, which these places give a leg of equal thigh and shank).
   */

  /*
   * A folded sitting.
   */
  export type FloorSeatKind = "crossed" | "side";

  /*
   * A place in the pelvis's floor frame, from the floor point under the middle
   * of the hip joints: to the body's left, up and ahead, thigh lengths.
   */
  export interface IFloorSeatPlace {
    /*
     * To the body's left; negative to its right.
     */
    left: number;

    /*
     * Above the floor.
     */
    up: number;

    /*
     * Ahead of the hip joints.
     */
    ahead: number;
  }
  /*
   * Tailor sitting, by leg: each ankle on the floor past the other hip, the
   * left shank in front of the right, each knee out, ahead and a little up
   * (provisional).
   */
  export const FLOOR_SEAT_CROSSED: Readonly<
    Record<AutoMovieHumanSide, IFloorSeatCROSSEDEntryItem>
  > = {
    left: {
      ankle: { left: -0.55, up: 0, ahead: 0.45 },
      knee: { left: 1.1, up: 0.35, ahead: 0.9 },
    },
    right: {
      ankle: { left: 0.55, up: 0, ahead: 0.25 },
      knee: { left: -1.1, up: 0.35, ahead: 0.9 },
    },
  };

  /*
   * Side sitting, by leg: both ankles to the right, the left one ahead of the
   * right hip and the right one out beside it, both knees ahead and to the
   * left, low (provisional).
   */
  export const FLOOR_SEAT_SIDE: Readonly<
    Record<AutoMovieHumanSide, IFloorSeatSIDEEntryItem>
  > = {
    left: {
      ankle: { left: -0.3, up: 0, ahead: 0.4 },
      knee: { left: 1.2, up: 0.1, ahead: 0.8 },
    },
    right: {
      ankle: { left: -0.9, up: 0, ahead: -0.1 },
      knee: { left: 0.4, up: 0.1, ahead: 1 },
    },
  };
  /*
   * The share of the arm's length, shoulder to wrist, at which the supporting
   * hand of side sitting is set down: nearly straight, as an arm leant on is
   * (provisional).
   */
  export const FLOOR_SEAT_REACH: number = 0.95;

  /*
   * The height of a folded leg's ankle joint over the floor, in standing ankle
   * heights: the foot lies on its side, so the joint is about half the ankle's
   * breadth up (provisional).
   */
  export const FLOOR_SEAT_ANKLE: number = 0.5;

  export interface IFloorSeatCROSSEDEntryItem {
    ankle: IFloorSeatPlace;
    knee: IFloorSeatPlace;
  }
  export interface IFloorSeatSIDEEntryItem {
    ankle: IFloorSeatPlace;
    knee: IFloorSeatPlace;
  }

  export interface IFloorSeatTableEntryItem {
    ankle: IFloorSeatPlace;
    knee: IFloorSeatPlace;
  }

  /*
   * Joint-space origins needed by both folded-leg placements.
   */
  export const FLOOR_SEAT_LEG_BONES: readonly AutoMovieHumanoidBone[] = [
    "leftUpperLeg",
    "rightUpperLeg",
    "leftLowerLeg",
    "rightLowerLeg",
    "leftFoot",
    "rightFoot",
  ];

  /*
   * Side sitting also measures its supporting shoulder, elbow and wrist.
   */
  export const FLOOR_SEAT_SIDE_BONES: readonly AutoMovieHumanoidBone[] = [
    ...FLOOR_SEAT_LEG_BONES,
    "leftUpperArm",
    "leftLowerArm",
    "leftHand",
  ];

  /*
   * A posture's legs moved a ratio of the way from where its joints hold them
   * to a folded sitting, and for side sitting its left hand to the floor. Each
   * changing posture still supplies its own hips, limbs and heading.
   * Parameter body: The unchanged body/rest/surface geometry of this floor plan.
   * Parameter kind: The unchanged authored crossed or side sitting.
   * Returns: The reader, at a posture, its root placed and its legs set by joints,
   * and a ratio from 0 where the joints hold the legs to 1 folded, of the posture
   * with the leg goals, and the hand's for side sitting; the posture itself at no
   * ratio. The hand bears (`planted`) once it is down.
   */
  export function prepareFloorSeat(
    body: IAutoMovieMotionHumanBody,
    kind: FloorSeatKind,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ) => IAutoMovieMotionHumanPosture {
    const frames: IHumanPoseBones = preparePoseBones(
      body,
      kind === "side" ? FLOOR_SEAT_SIDE_BONES : FLOOR_SEAT_LEG_BONES,
    );
    const table: Readonly<Record<AutoMovieHumanSide, IFloorSeatTableEntryItem>> =
      kind === "crossed" ? FLOOR_SEAT_CROSSED : FLOOR_SEAT_SIDE;
    function local(point: IFloorSeatPlace, up: number): IAutoMovieVector3 {
      return {
        x: point.left * body.measure.thigh,
        y: point.up * body.measure.thigh + up,
        z: point.ahead * body.measure.thigh,
      };
    }
    const ankleUp: number = FLOOR_SEAT_ANKLE * body.measure.ankleHeight;
    const leftLeg: ReturnType<typeof prepareLeg> = prepareLeg(
      local(table.left.ankle, ankleUp),
      local(table.left.knee, 0),
    );
    const rightLeg: ReturnType<typeof prepareLeg> = prepareLeg(
      local(table.right.ankle, ankleUp),
      local(table.right.knee, 0),
    );
    const side: boolean = kind === "side";
    const wrist: number = 0.2 * body.measure.hand;
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    const handFacing: ReturnType<typeof HumanHand.prepareRotation> =
      HumanHand.prepareRotation("left");
    const hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
      AutoMovieMotionHumanBend.prepareHang(body, "left", 0.2);
    return (
      posture: IAutoMovieMotionHumanPosture,
      ratio: number,
    ): IAutoMovieMotionHumanPosture => {
      if (ratio <= 0) return posture;
      const s: number = Math.min(1, ratio);
      const bones: IAutoMovieResolvedBones = frames(
        resolve({ ...posture, limbs: {} }).pose,
      );
      const leftHip: IAutoMovieVector3 =
        bones[AutoMovieEngineBoneIndex.leftUpperLeg]!.worldPosition;
      const rightHip: IAutoMovieVector3 =
        bones[AutoMovieEngineBoneIndex.rightUpperLeg]!.worldPosition;
      const floor: IHumanFramePrepared = prepareHumanFrame({
        origin: {
          x: (leftHip.x + rightHip.x) / 2,
          y: 0,
          z: (leftHip.z + rightHip.z) / 2,
        },
        yaw: posture.yaw,
      });
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
        ...posture.limbs,
        leftLeg: leftLeg(
          floor,
          bones[AutoMovieEngineBoneIndex.leftFoot]!,
          bones[AutoMovieEngineBoneIndex.leftLowerLeg]!,
          s,
        ),
        rightLeg: rightLeg(
          floor,
          bones[AutoMovieEngineBoneIndex.rightFoot]!,
          bones[AutoMovieEngineBoneIndex.rightLowerLeg]!,
          s,
        ),
      };
      if (side) {
        const hand: IAutoMovieResolvedBone =
          bones[AutoMovieEngineBoneIndex.leftHand]!;
        // The hand goes down beside the body where the arm, `REACH` of its length out, meets the floor from the shoulder; straight under the shoulder when even that is short.
        const shoulder: IAutoMovieVector3 =
          bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition;
        const elbow: IAutoMovieVector3 =
          bones[AutoMovieEngineBoneIndex.leftLowerArm]!.worldPosition;
        const arm: number =
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(elbow, shoulder),
          ) +
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(hand.worldPosition, elbow),
          );
        const out: number = Math.sqrt(
          Math.max(0, (FLOOR_SEAT_REACH * arm) ** 2 - (shoulder.y - wrist) ** 2),
        );
        const aside: IAutoMovieVector3 = floor.direction({
          x: out,
          y: 0,
          z: 0,
        });
        limbs.leftArm = {
          point: AutoMovieEngineVector3.prepareLerp(hand.worldPosition, {
            x: shoulder.x + aside.x,
            y: wrist,
            z: shoulder.z + aside.z,
          })(s),
          rotation: AutoMovieEngineQuaternion.prepareSlerp(
            hand.worldRotation,
            handFacing({
              fingers: floor.direction({ x: 1, y: 0, z: 0 }),
              palm: { x: 0, y: -1, z: 0 },
            }),
          )(s),
          bend: hang(posture),
          planted: s >= 1,
        };
      }
      return { ...posture, limbs };
    };
  }

  /*
   * A folded leg's goal, of its ankle's and knee's places on the floor, at the
   * floor's frame, the leg's foot and lower leg as its joints hold them and the
   * ratio folded.
   */
  function prepareLeg(
    ankle: IAutoMovieVector3,
    knee: IAutoMovieVector3,
  ): (
    floor: IHumanFramePrepared,
    foot: IAutoMovieResolvedBone,
    lower: IAutoMovieResolvedBone,
    ratio: number,
  ) => IAutoMovieHumanLimbGoal {
    return (
      floor: IHumanFramePrepared,
      foot: IAutoMovieResolvedBone,
      lower: IAutoMovieResolvedBone,
      ratio: number,
    ): IAutoMovieHumanLimbGoal => ({
      point: AutoMovieEngineVector3.prepareLerp(
        foot.worldPosition,
        floor.point(ankle),
      )(ratio),
      bend: AutoMovieEngineVector3.prepareLerp(
        lower.worldPosition,
        floor.point(knee),
      )(ratio),
    });
  }
}
