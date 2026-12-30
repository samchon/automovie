import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMagazine } from "../../models/weapons/AutoMovieArchetypeMagazine";
import { difference } from "../authored-measures/difference";
import { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";

/**
 * What a full magazine's rounds add, kilograms, by kind: a full-size pistol's
 * load, and a rifle's magazine loaded less the same one empty.
 *
 * @reference [T.REX Arms](https://www.trex-arms.com/store/magpul-ar-m4-pmag-336599):
 *   the PMAG 30's 503 g loaded and 146 g empty.
 */
export const MAGAZINE_ROUNDS: Readonly<Record<AutoMovieArchetypeMagazine.Kind, IAutoMovieModelDeclaration.IArithmetic<never>>> = {
  pistol: AutoMovieArchetypeHandgun.LOAD_MASSES.fullSize,
  rifle: difference<never>(0.503, 0.146),
};
