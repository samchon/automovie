import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeSkateboard } from "../../models/sport/equipment/AutoMovieArchetypeSkateboard";

/**
 * What a skateboard measures where its author says nothing, metres and degrees.
 *
 * - `thickness`: seven plies
 *   (https://powell-peralta.com/powell-peralta-chin-mask-skateboard-deck-black-8-5-x-33-5)
 *   of a veneer "normally 1/16 in thick"
 *   (https://roa-rockit.squarespace.com/skateboard-building/2015/3/14/understand-the-materials).
 * - `truck`: Independent's Stage 11 Standard, "55MM HEIGHT"
 *   (https://independenttrucks.com/trucks).
 * - `wheel`: Spitfire's Formula Four Classic, 52 mm
 *   (https://www.skatedeluxe.com/en/p/spitfire-formula-four-classic-wheels-white-green-52-mm-99a-4-pack_p123290?cic=GB).
 *
 * The kicked ends, the lean and the pivot are estimated.
 */
export const SKATEBOARD_REFERENCE: Readonly<
  Record<AutoMovieArchetypeSkateboard.Free, number>
> = {
  thickness: (7 / 16) * AutoMovieArchetypeUnits.INCH,
  truck: 55 * AutoMovieArchetypeUnits.MILLIMETRE,
  wheel: 52 * AutoMovieArchetypeUnits.MILLIMETRE,
  nose: 0.17,
  tail: 0.16,
  kick: 20,
  corner: 0.08,
  pop: 0.03,
  lean: 15,
  pivot: 45,
};
