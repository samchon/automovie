import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import { HUMAN_FOOT_SOCKETS } from "../../posture/internal/HUMAN_FOOT_SOCKETS";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { GymnasticsFlight } from "../../sport/internal/GymnasticsFlight";
import { floorEntry } from "./floorEntry";

export namespace lieDownRelease {
  /*
   * The release from a standing entry's first phase into the second
   * (`floorEntry.prepareBetween`): from the frozen posture placed at the
   * first phase's end to the posture placed at the second's. From a seat,
   * unload the feet before extending the legs to the supine posture.
   *
   * Part of `lieDown.plan`, which prepares it once per plan.
   * Parameter prepared: What the plan prepared for it.
   * Returns: The plan's `release`.
   */
  export function prepareLieDownRelease(
    prepared: ILieDownReleasePrepared,
  ): LieDownReleaseRelease {
    const { body, from, to, unloadFeet }: ILieDownReleasePrepared = prepared;
    const freeze: ReturnType<typeof GymnasticsFlight.prepareFreeze> =
      GymnasticsFlight.prepareFreeze(body);
    const entry: ReturnType<typeof freeze> = freeze(from);
    const between: LieDownReleaseRelease = floorEntry.prepareBetween(
      body,
      entry.posture,
      to,
    );
    if (!unloadFeet) return between;

    const end: ReturnType<typeof freeze> = freeze(to);
    const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
      "leftLowerLeg",
      "rightLowerLeg",
      "leftFoot",
      "rightFoot",
    ]);
    const startBones: IAutoMovieResolvedBones = bones(entry.pose);
    const endBones: IAutoMovieResolvedBones = bones(end.pose);
    const left: ReturnType<typeof prepareFoot> = prepareFoot(
      body,
      "left",
      startBones,
      endBones,
      entry.posture,
      end.posture,
    );
    const right: ReturnType<typeof prepareFoot> = prepareFoot(
      body,
      "right",
      startBones,
      endBones,
      entry.posture,
      end.posture,
    );
    return (weight: number): IAutoMovieMotionHumanPosture => {
      if (weight <= 0) return entry.posture;
      if (weight >= 1) return end.posture;
      const posture: IAutoMovieMotionHumanPosture = between(weight);
      const leftFoot: IUnloadedFoot = left(weight);
      const rightFoot: IUnloadedFoot = right(weight);
      return {
        ...posture,
        joints: {
          ...posture.joints,
          leftToes: leftFoot.toes,
          rightToes: rightFoot.toes,
        },
        limbs: {
          ...posture.limbs,
          leftLeg: leftFoot.goal,
          rightLeg: rightFoot.goal,
        },
      };
    };
  }

  /*
   * Allocate each part of the foot path by its distance. In the bearing band
   * the sole only rises or settles. Its turn and travel run above the band,
   * measured at the actual sole sockets.
   */
  function prepareFoot(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    startBones: IAutoMovieResolvedBones,
    endBones: IAutoMovieResolvedBones,
    from: IAutoMovieMotionHumanPosture,
    to: IAutoMovieMotionHumanPosture,
  ): (weight: number) => IUnloadedFoot {
    const foot: number = AutoMovieEngineBoneIndex[`${side}Foot`];
    const knee: number = AutoMovieEngineBoneIndex[`${side}LowerLeg`];
    const start: IAutoMovieResolvedBone = startBones[foot]!;
    const end: IAutoMovieResolvedBone = endBones[foot]!;
    const fromToes: IUnloadedFoot["toes"] =
      from.joints[`${side}Toes`] ?? [0, 0, 0];
    const toToes: IUnloadedFoot["toes"] =
      to.joints[`${side}Toes`] ?? [0, 0, 0];
    const offsets: ReturnType<typeof prepareHumanFootOffset>[] =
      HUMAN_FOOT_SOCKETS.map((socket) =>
        prepareHumanFootOffset(body, side, socket),
      );
    const clearance: number =
      HUMAN_FOOT_BEARING + AutoMovieEngineFilmTolerance.REFINEMENT;
    function rise(
      ankle: IAutoMovieVector3,
      turn: IAutoMovieQuaternion,
      toes: number,
    ): number {
      const lowest: number = Math.min(
        ...offsets.map((offset): number =>
          AutoMovieEngineQuaternion.rotateVector(turn, offset(toes)).y,
        ),
      );
      return Math.max(0, clearance - (ankle.y + lowest));
    }
    const up: number = rise(
      start.worldPosition,
      start.worldRotation,
      fromToes[0],
    );
    const down: number = rise(end.worldPosition, end.worldRotation, toToes[0]);
    const travel: number = Math.max(
      AutoMovieEngineFilmTolerance.REFINEMENT,
      AutoMovieEngineVector3.distance(start.worldPosition, end.worldPosition),
    );
    const length: number = up + travel + down;
    const depart: number = up / length;
    const arrive: number = 1 - down / length;
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const ankleAt: (weight: number) => IAutoMovieVector3 =
      AutoMovieEngineVector3.prepareLerp(
        start.worldPosition,
        end.worldPosition,
      );
    const turnAt: (weight: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareSlerp(
        start.worldRotation,
        end.worldRotation,
      );
    const bendAt: (weight: number) => IAutoMovieVector3 =
      AutoMovieEngineVector3.prepareLerp(
        startBones[knee]!.worldPosition,
        endBones[knee]!.worldPosition,
      );
    return (weight: number): IUnloadedFoot => {
      const along: number = share(
        Math.min(1, Math.max(0, (weight - depart) / (arrive - depart))),
      );
      const ankle: IAutoMovieVector3 = ankleAt(along);
      const rotation: IAutoMovieQuaternion = turnAt(along);
      const toes: IUnloadedFoot["toes"] = [
        fromToes[0] + (toToes[0] - fromToes[0]) * along,
        fromToes[1] + (toToes[1] - fromToes[1]) * along,
        fromToes[2] + (toToes[2] - fromToes[2]) * along,
      ];
      const lift: number =
        weight < depart
          ? up * share(weight / depart)
          : weight > arrive
            ? down * share((1 - weight) / (1 - arrive))
            : rise(ankle, rotation, toes[0]);
      return {
        goal: {
          point: { ...ankle, y: ankle.y + lift },
          rotation,
          bend: bendAt(along),
          planted: false,
        },
        toes,
      };
    };
  }

  interface IUnloadedFoot {
    readonly goal: IAutoMovieHumanLimbGoal;
    readonly toes: readonly [number, number, number];
  }

  /*
   * The `release` of `lieDown.plan`, built from what that plan prepared.
   */

  /*
   * The first unplanted phase begins at its actual released joints.
   */
  export type LieDownReleaseRelease = (
    weight: number,
  ) => IAutoMovieMotionHumanPosture;

  /*
   * What `lieDown.plan` prepared for its `release`.
   */
  export interface ILieDownReleasePrepared {
    /*
     * The `body` `lieDown.plan` prepared.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The posture placed at the first phase's end.
     */
    from: IAutoMovieMotionHumanPosture;

    /*
     * The posture placed at the second's.
     */
    to: IAutoMovieMotionHumanPosture;

    /* The supported seat hands off to legs extended over the floor. */
    unloadFeet: boolean;
  }
}
