import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";

/**
 * The gun's service, read at the 1861 Ordnance Manual and Gibbon: the 6-pdr's
 * shot, 3.58 in (p. 34); the lanyard, "a piece of strong cod-line (about
 * .2 inch diam.) 12 feet long", a hook at one end and a toggle .75 inch across and 4 inches
 * long at the other (p. 132); the friction primer's long tube 1.75 inch and
 * its wire 3.4 inches (p. 298); the trail handspike, 53 inches long (p.
 * 137).
 */
export const FIELD_GUN_SERVICE: Readonly<
  AutoMovieArchetypeCannon.IFieldGunService & Record<"shot", number>
> = {
  shot: 3.58 * AutoMovieArchetypeUnits.INCH,
  lanyard: 12 * AutoMovieArchetypeUnits.FOOT,
  toggle: {
    diameter: 0.75 * AutoMovieArchetypeUnits.INCH,
    length: 4 * AutoMovieArchetypeUnits.INCH,
  },
  tube: 1.75 * AutoMovieArchetypeUnits.INCH,
  wire: 3.4 * AutoMovieArchetypeUnits.INCH,
  handspike: 53 * AutoMovieArchetypeUnits.INCH,
};
