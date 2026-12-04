import type { IAutoMovieMotionHumanSignature, IAutoMovieResolvedBones } from "@automovie/interface";
import { prepareHumanCollidersDistance } from "../../posture/internal/prepareHumanCollidersDistance";
import { prepareHumanSignatureBones } from "./prepareHumanSignatureBones";

/**
 * How far apart two performers are: the least signed distance from any joint
 * centre of either to the other's colliders, metres, negative when a joint
 * lies inside the other body.
 *
 * @param reader One performer.
 * @param partner The other, in the same motion.
 * @returns The reader of the least distance at a film second.
 */
export function prepareHumanSignatureSeparation(
  reader: IAutoMovieMotionHumanSignature.IReader,
  partner: IAutoMovieMotionHumanSignature.IReader,
): (t: number) => number {
  const bones: (t: number) => IAutoMovieResolvedBones = prepareHumanSignatureBones(reader);
  const others: (t: number) => IAutoMovieResolvedBones =
    prepareHumanSignatureBones(partner);
  const distanceTo: ReturnType<typeof prepareHumanCollidersDistance> =
    prepareHumanCollidersDistance(partner.body);
  const distanceFrom: ReturnType<typeof prepareHumanCollidersDistance> =
    prepareHumanCollidersDistance(reader.body);
  return (t: number): number => {
    const mine = bones(t);
    const theirs = others(t);
    const intoTheirs: ReturnType<typeof distanceTo> = distanceTo(theirs);
    const intoMine: ReturnType<typeof distanceFrom> = distanceFrom(mine);
    let least: number = Infinity;
    for (const bone of mine)
      if (bone !== undefined)
        least = Math.min(least, intoTheirs(bone.worldPosition).distance);
    for (const bone of theirs)
      if (bone !== undefined)
        least = Math.min(least, intoMine(bone.worldPosition).distance);
    return least;
  };
}
