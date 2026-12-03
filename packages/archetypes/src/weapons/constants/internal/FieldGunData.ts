import { AutoMovieArchetypeUnits } from "../../../core/AutoMovieArchetypeUnits";

export namespace FieldGunData {
  /*
   * The 1862 Ordnance Manual, read at its scan.
   */
  export const ORDNANCE: string =
    "Ordnance Manual for the Use of the Officers of the United States Army, 3rd ed., Lippincott, Philadelphia 1862 (https://archive.org/details/ordnancemanualfo00unitrich)";

  /*
   * Gibbon's manual, read at its scan.
   */
  export const GIBBON: string =
    "John Gibbon, The Artillerist's Manual, Van Nostrand, New York 1860 (https://archive.org/details/bub_gb_8FEkwTZd9FMC)";

  /*
   * An inch, metres.
   */
  export const IN: number = AutoMovieArchetypeUnits.INCH;

  /*
   * A yard, metres: three feet.
   */
  export const YARD: number = 3 * AutoMovieArchetypeUnits.FOOT;
}
