import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKeyframeSearch,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { prepareHumanLimbReference } from "../mobility-aids/crutches/prepareHumanLimbReference";
import type { BearingFootPlantBearing } from "./BearingFootPlantBearing";
import type { IBearingFootPlantWindow } from "./IBearingFootPlantWindow";
import type { ReadBearingFootPlant } from "./ReadBearingFootPlant";

/** Read a named plant when native limb tracks have written only its joints. */
export function prepareBearingFootPlants(
  body: IAutoMovieMotionHumanBody,
  motion: IAutoMovieMotionHumanPrepared,
  offset: number,
): BearingFootPlantBearing | undefined {
  const left: ReadBearingFootPlant | undefined = prepareFoot("left");
  const right: ReadBearingFootPlant | undefined = prepareFoot("right");
  return left === undefined && right === undefined
    ? undefined
    : (side, t, pose, posture): IAutoMovieHumanLimbGoal | undefined =>
        (side === "left" ? left : right)?.(t, pose, posture);

  function prepareFoot(
    side: AutoMovieHumanSide,
  ): ReadBearingFootPlant | undefined {
    const foot = `${side}Foot` as const;
    const lower = `${side}LowerLeg` as const;
    const toes = `${side}Toes` as const;
    const windows: IBearingFootPlantWindow[] = motion.contacts
      .filter(
        (contact: IAutoMovieMotionHumanPreparedContact): boolean =>
          contact.part === foot &&
          (contact.kind === "plant" || contact.kind === "pivot"),
      )
      .map((
        contact: IAutoMovieMotionHumanPreparedContact,
      ): IBearingFootPlantWindow => {
        const { socket }: IAutoMovieMotionHumanPreparedContact = contact;
        const name: IAutoMovieMotionHumanFoot.Socket | undefined =
          typeof socket === "string"
            ? socket
            : socket?.type === "named"
              ? socket.name
              : undefined;
        return {
          start: offset + contact.start * motion.end,
          end: offset + contact.end * motion.end,
          local:
            contact.kind === "plant" && name !== undefined
              ? prepareHumanFootOffset(body, side, name)
              : undefined,
        };
      });
    if (
      windows.every(({ local }: IBearingFootPlantWindow): boolean => local === undefined)
    )
      return undefined;
    const active: (t: number) => IBearingFootPlantWindow | undefined =
      AutoMovieCoreKeyframeSearch.prepareFirstContaining(windows.reverse());
    const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
      foot,
      lower,
    ]);
    const reference: ReturnType<typeof prepareHumanLimbReference> =
      prepareHumanLimbReference(`${side}Leg`);
    return (t, pose, posture): IAutoMovieHumanLimbGoal | undefined => {
      const local: IBearingFootPlantWindow["local"] = active(t)?.local;
      if (local === undefined) return undefined;
      const bones: IAutoMovieResolvedBones = posed(pose);
      const ankle: IAutoMovieResolvedBone = bones[AutoMovieCoreBoneIndex[foot]]!;
      return {
        point: ankle.worldPosition,
        rotation: ankle.worldRotation,
        bend: bones[AutoMovieCoreBoneIndex[lower]]!.worldPosition,
        contact: local(posture.joints[toes]?.[0]),
        reference: reference(pose),
        planted: true,
      };
    };
  }
}
