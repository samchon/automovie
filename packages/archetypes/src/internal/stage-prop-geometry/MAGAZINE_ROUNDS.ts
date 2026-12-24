import type { AutoMovieArchetypeMagazine } from "../../models/weapons/AutoMovieArchetypeMagazine";
import { HANDGUN_AMMUNITION } from "../stage-mechanisms/HANDGUN_AMMUNITION";

/**
 * What a full magazine's rounds add, kilograms, by kind: a full-size pistol's
 * load, and a rifle's magazine loaded less the same one empty.
 *
 * @reference [T.REX Arms](https://www.trex-arms.com/store/magpul-ar-m4-pmag-336599):
 *   the PMAG 30's 503 g loaded and 146 g empty.
 */
export const MAGAZINE_ROUNDS: Readonly<Record<AutoMovieArchetypeMagazine.Kind, number>> = {
  pistol: HANDGUN_AMMUNITION.fullSize,
  rifle: 0.503 - 0.146,
};
