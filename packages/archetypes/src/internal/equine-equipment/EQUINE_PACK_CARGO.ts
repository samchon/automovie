import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { IEquinePackCargo } from "./IEquinePackCargo";

/*
 * An equid's pack saddle, laid on its body: the Phillips cargo pack saddle of
 * FM 25-7 (War Department, Pack Transportation, 1944;
 * https://ciehub.info/ref/FM/25-7_1944.pdf), its pads over the back, a cinch
 * round the barrel, a breast collar, a croup piece and a breeching, with a load
 * against each side.
 *
 * The saddle is sized for the equid it is laid on: the manual's cargo saddle
 * fits its pack mule, 14 3/4 to 15 1/2 hands, so an equid of another height
 * takes its pads scaled by its height over that mule's, and its weight by the
 * cube of that ratio, the isometric similarity the equids' mass law rests on
 * (`AutoMovieArchetypeEquine.MASS`); a mule of the manual's middle height
 * carries the read saddle. The pads drape over the barrel from the spine,
 * centred where a riding saddle sits (`AutoMovieArchetypeEquine.SADDLE`, an
 * estimate the manual's placement, 2 or 3 inches behind the shoulder blade,
 * cannot replace, since the body has no shoulder blade). The breast collar
 * bears just above the point of shoulder (par. 13d), the breeching's body piece
 * an inch behind the buttocks (par. 13c(1)), and the croup piece ends over the
 * croup a hand's breadth above the tail's root (par. 13c(1)), the packer's hand
 * being ANSUR II's (`BANDS`).
 */
/**
 * The Phillips cargo pack saddle, FM 25-7 par. 8a, p. 20: "Pads are 23 by 25
 * inches", taken as 23 along the back and 25 across it, a provisional
 * assignment since the manual does not say which is which; it "weighs 72
 * pounds (exclusive of breeching and cinches)", and rigged "with these
 * accessories, it weighs approximately 95 pounds" (par. 9, p. 20).
 */
export const EQUINE_PACK_CARGO: Readonly<IEquinePackCargo> = {
  along: 23 * AutoMovieArchetypeUnits.INCH,
  across: 25 * AutoMovieArchetypeUnits.INCH,
  mass: 72 * AutoMovieArchetypeUnits.POUND,
  rigged: 95 * AutoMovieArchetypeUnits.POUND,
};
