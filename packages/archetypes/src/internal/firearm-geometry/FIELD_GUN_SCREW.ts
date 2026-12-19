import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { IFieldGunScrew } from "./IFieldGunScrew";

/**
 * The elevating screw (Mordecai, Artillery for the United States Land
 * Service, 1849, p. 73,
 * https://archive.org/details/artilleryforunit00unitrich): the field
 * carriage's screw is forged from 2 in round iron, 15 in long, and turned in
 * a brass box let into the stock, its head bearing under the breech; "the
 * base ring rests upon the head of the elevating screw" (Benton). `bar` is
 * that bar's diameter. `pitch` is ten threads to the inch, the mountain
 * howitzer's screw, which Mordecai says is "finished in the same manner as
 * the screw for a field carriage": borrowed, provisional, since no thread is
 * given for the field screw itself (searched: the 1850, 1861 and 1862
 * Ordnance Manuals, Gibbon 1860, Benton 1862, the 1845 and 1863 Instruction
 * for Field Artillery, Roberts 1861; records/elevating-screw.md).
 */
export const FIELD_GUN_SCREW: Readonly<IFieldGunScrew> = {
  bar: 2 * AutoMovieArchetypeUnits.INCH,
  pitch: AutoMovieArchetypeUnits.INCH / 10,
};
