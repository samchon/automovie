import type { IAutoMovieHumanHairPigment } from "@automovie/interface";

import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import { settleHumanFields } from "../appearance-model/settleHumanFields";
import { HUMAN_HAIR_SWATCHES } from "./HUMAN_HAIR_SWATCHES";
import type { HumanHairColor } from "./HumanHairColor";

/**
 * Turn an authored hair colour into one that can be drawn, and name what was changed.
 *
 * A number outside its range takes the nearest one inside, a dye without a colour is left
 * out, and an unknown word becomes brown.
 *
 * @param path Path of the colour in the authored record.
 * @param color Authored colour. It is not written.
 * @param findings Takes one finding a change.
 * @returns The colour to draw, the authored one itself where nothing is changed.
 */
export function settleHumanHairColor(
  path: string,
  color: HumanHairColor,
  findings: IHumanAppearanceFinding[],
): HumanHairColor {
  if (typeof color === "string") {
    if (Object.hasOwn(HUMAN_HAIR_SWATCHES, color)) return color;
    findings.push({
      path,
      reason: `${color} is no known colour, and brown is drawn.`,
    });
    return "brown";
  }
  const before: number = findings.length;
  const { dye, ...own }: IAutoMovieHumanHairPigment = settleHumanFields(
    path,
    color,
    { eumelanin: AMOUNT, pheomelanin: AMOUNT, white: SHARE },
    findings,
  );
  const known: boolean = dye === undefined ||
    /^#[0-9A-Fa-f]{6}$/u.test(dye.color);
  if (!known)
    findings.push({ path: `${path}.dye.color`, reason: `${dye!.color} is no #RRGGBB colour. The dye is left out.` });
  const drawn: IAutoMovieHumanHairPigment = {
    ...own,
    ...(dye !== undefined && known &&
      { dye: settleHumanFields(`${path}.dye`, dye, { strength: SHARE, from: SHARE, to: SHARE }, findings) }),
  };
  return findings.length === before ? color : drawn;
}

/** Range of the amount of a pigment. */
const AMOUNT: readonly [number, number] = [0, 10];

/** Range of a share. */
const SHARE: readonly [number, number] = [0, 1];
