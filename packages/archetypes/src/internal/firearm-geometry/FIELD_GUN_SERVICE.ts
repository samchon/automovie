import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { IFieldGunService } from "./IFieldGunService";

/**
 * The gun's service, read at the 1861 Ordnance Manual and Gibbon: the 6-pdr's
 * shot, 3.58 in (p. 34); its recoil, "under some
 * circumstances the 6-pdr. gun will recoil but 1½ or 2 yards" (Gibbon, p.
 * 272); the lanyard, "a piece of strong cod-line (about .2 inch diam.) 12
 * feet long", a hook at one end and a toggle .75 inch across and 4 inches
 * long at the other (p. 132); the friction primer's long tube 1.75 inch and
 * its wire 3.4 inches (p. 298); the trail handspike, 53 inches long (p.
 * 137).
 */
export const FIELD_GUN_SERVICE: Readonly<IFieldGunService> = {
  shot: 3.58 * AutoMovieArchetypeUnits.INCH,
  // Three feet to the yard.
  recoil: { least: 1.5 * 3 * AutoMovieArchetypeUnits.FOOT, most: 2 * 3 * AutoMovieArchetypeUnits.FOOT },
  lanyard: 12 * AutoMovieArchetypeUnits.FOOT,
  line: 0.2 * AutoMovieArchetypeUnits.INCH,
  toggle: {
    diameter: 0.75 * AutoMovieArchetypeUnits.INCH,
    length: 4 * AutoMovieArchetypeUnits.INCH,
  },
  tube: 1.75 * AutoMovieArchetypeUnits.INCH,
  wire: 3.4 * AutoMovieArchetypeUnits.INCH,
  handspike: 53 * AutoMovieArchetypeUnits.INCH,
};
