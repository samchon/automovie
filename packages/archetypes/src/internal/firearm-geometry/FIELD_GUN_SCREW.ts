import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";

/**
 * The elevating screw (Mordecai, Artillery for the United States Land
 * Service, 1849, p. 73,
 * https://archive.org/details/artilleryforunit00unitrich): the field
 * carriage's screw is forged from 2 in round iron, 15 in long, and turned in
 * a brass box let into the stock, its head bearing under the breech; "the
 * base ring rests upon the head of the elevating screw" (Benton). `bar` is
 * that bar's diameter. `pitch` is ten threads to the inch, the mountain
 * howitzer's screw, which Mordecai says is "finished in the same manner as
 * the screw for a field carriage".
 */
export const FIELD_GUN_SCREW: Readonly<AutoMovieArchetypeCannon.IFieldGunScrew> = {
  bar: 2 * AutoMovieArchetypeUnits.INCH,
  pitch: AutoMovieArchetypeUnits.INCH / 10,
};
