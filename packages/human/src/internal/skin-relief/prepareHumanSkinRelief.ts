import type { IHumanFaceLandmarks } from "./IHumanFaceLandmarks";
import { prepareHumanWrinkles } from "./prepareHumanWrinkles";
import { sampleHumanPores } from "./sampleHumanPores";
import { unwrapHumanFacePoint } from "./unwrapHumanFacePoint";
import { weighHumanFaceSkin } from "./weighHumanFaceSkin";

/**
 * Compose one wearer's fine facial relief: pores and wrinkles as one height
 * over the rest surface, metres.
 *
 * Full `wrinkles` draws the depths of `layHumanWrinkleCurves`. Zero keeps the lines of
 * young skin: the deepest line, 1.7 mm, scales to 0.1 mm. Depth is linear between the two. The ends are sourced, but
 * no study was found that relates the share between them to age or exposure.
 *
 * The returned height takes a rest point in metres, the forward component of
 * its unit normal and the vermilion's share there. The vermilion has no hair
 * follicles, so it has no pores.
 *
 * @reference Skin Res Technol, doi:10.1111/srt.13190, PMC9838641: the primary lines of
 *   young skin, 30 to 100 um deep.
 *
 * @param face Wearer's landmarks.
 * @param wrinkles Authored depth, from zero to one.
 * @param seed Unsigned 32-bit seed.
 * @param scale Share of the relief's slopes that the material draws. It softens
 *   the lines of young skin. The pores keep their measured depth under it.
 * @param pores Depth of the pores over the usual ones. Zero draws none.
 */
export function prepareHumanSkinRelief(
  face: IHumanFaceLandmarks,
  wrinkles: number,
  seed: number,
  scale: number,
  pores: number = 1,
): (
  x: number,
  y: number,
  z: number,
  facing: number,
  vermilion: number,
) => number {
  if (wrinkles < 0 || wrinkles > 1)
    throw new RangeError("Skin wrinkles outside the appearance contract");
  const lines: ReturnType<typeof prepareHumanWrinkles> = prepareHumanWrinkles(
    face,
    seed,
  );
  const depth: number = YOUNG + (1 - YOUNG) * wrinkles;
  return (
    x: number,
    y: number,
    z: number,
    facing: number,
    vermilion: number,
  ): number => {
    const weight: number = weighHumanFaceSkin(face, 1000 * y, facing);
    if (weight <= 0) return 0;
    return (
      depth * lines(unwrapHumanFacePoint(face, x, z), 1000 * y, facing) +
      (pores === 0 ? 0 : pores * weight * (1 - vermilion) * sampleHumanPores(x, y, z, seed) / scale)
    ) / 1000;
  };
}

/** Deepest primary line of young skin over the deepest wrinkle. */
const YOUNG: number = 0.1 / 1.7;
