import type { AutoMovieArchetypeDeer } from "../../animals/AutoMovieArchetypeDeer";

/*
 * The recipe values AutoMovieArchetypeDeer publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace DeerRecipe {
  /*
   * Ochiai and Asada 1995, Chiba 3(2):223-232, Table 7, printed p. 227 (PDF p.
   * 5): Boso males age four or more, measured in October 1992/1993. Table 1
   * gives 24 deer for each antler trait; left/right lengths and base diameters
   * were averaged per deer. The curve length, tip-to-tip width and base ellipse
   * diameters below convert its centimetre means to metres. Curve length
   * follows the antler, not a straight root-to-tip distance.
   * http://www.chiba-muse.or.jp/NATURAL/cms/wp-content/uploads/2024/01/journal_03-2_11ochiai.pdf
   * The body study samples different trait counts. The separate 1997 skull and
   * limb references come from older animals.
   */
  export const ANTLERS: Readonly<AutoMovieArchetypeDeer.IAntlers> = {
    curve: 0.489,
    tipWidth: 0.269,
    baseLong: 0.0347,
    baseShort: 0.028,
  };

  /*
   * Authored tines per beam and their length/main-beam and radius/main-beam
   * ratios.
   */
  export const CONSTRUCTION: Readonly<AutoMovieArchetypeDeer.IConstruction> = {
    tines: 2,
    tineLength: 0.28,
    tineRadius: 0.6,
  };
}
