import { HUMAN_FACE_MOTIONS } from "../face-motion/HUMAN_FACE_MOTIONS";
import type { IHumanFaceMotion } from "../face-motion/IHumanFaceMotion";

/** Every motion of the face that carries the lids, without the side of its eye, the way of each lid and the motion before which it gives way. */
export function listHumanLidShares(): readonly (readonly [channel: string, lids: IHumanFaceMotion.ILids, yields?: string])[] {
  return Object.entries(HUMAN_FACE_MOTIONS).flatMap(
    ([channel, { lids, yields }]) =>
      lids === undefined ? [] : [[channel, lids, yields] as const],
  );
}
