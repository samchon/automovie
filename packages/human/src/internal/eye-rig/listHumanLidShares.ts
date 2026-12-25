import { HUMAN_FACE_MOTIONS } from "../face-motion/HUMAN_FACE_MOTIONS";
import type { IHumanFaceMotion } from "../face-motion/IHumanFaceMotion";

/** Every motion of the face that carries the lids, without the side of its eye, and the way of each lid. */
export function listHumanLidShares(): readonly (readonly [channel: string, lids: IHumanFaceMotion.ILids])[] {
  return Object.entries(HUMAN_FACE_MOTIONS).flatMap(([channel, { lids }]) =>
    lids === undefined ? [] : [[channel, lids] as const]);
}
