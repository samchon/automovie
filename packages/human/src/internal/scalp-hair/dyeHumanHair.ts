import { AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import type { IHumanHairRandom } from "./IHumanHairRandom";
import { createHumanHairRandom } from "./createHumanHairRandom";

/**
 * Colour of one hair over the colour that its material shows.
 *
 * @param key Stream state of the hair.
 * @param blend Colours of the hairs, null where they are all alike.
 * @param along Place on the hair, from zero at the root to one.
 */
export function dyeHumanHair(
  key: number,
  blend: IHumanHairBlend | null,
  along: number,
): AutoMovieVector3Tuple {
  if (blend === null) return [1, 1, 1];
  const random: IHumanHairRandom = createHumanHairRandom(key ^ DYES);
  const own: AutoMovieVector3Tuple = random.next() >= blend.share
    ? blend.pigment
    : blend.white;
  if (blend.dye === null) return own;
  const { colour, strength, from, to }: NonNullable<IHumanHairBlend["dye"]> = blend.dye;
  const laid: number = strength * (from <= 0 ? 1 : U.smoothstepBetween(from - EDGE, from + EDGE, along)) *
    (to >= 1 ? 1 : 1 - U.smoothstepBetween(to - EDGE, to + EDGE, along));
  return [0, 1, 2].map(
    (c: number): number => own[c]! + laid * (colour[c]! - own[c]!),
  ) as AutoMovieVector3Tuple;
}

/** Opens a hair's dye apart from its growth. */
const DYES: number = 0x51ed270b;

/** ESTIMATE: half of the way over which a dye fades out, a share of the hair. */
const EDGE: number = 0.04;
