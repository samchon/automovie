import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";

/*
 * Coarse fittings of the existing tip-carried lever-arm launcher.
 *
 * Hansen 1992 describes axles in bearings, a net pouch, a separate firing catch
 * and loading tackle
 * (https://linnamuuseum.ee/JaanMarss/juhendid/Mehaanilised_kaugrelvad_keskajal/andmebaas/Middelaldercentret/Peter%20Vemming%20Hansen/acta.html).
 * Those relationships motivate these parts; their dimensions are construction
 * envelopes of SiegeArm's authored sections and control grip. The moving arm
 * and cradle section are designed together against their complete angular
 * floor-support domain; the section places the arm-tip socket. There is no
 * independent sling swing or historical sling-length claim. The windlass is the
 * existing authored crank, not Hansen's ground tackle. Cord diameter borrows
 * Tarver's 5/8-inch manila sling rope (1995, p.155,
 * https://uccshes.wordpress.com/wp-content/uploads/2012/09/reconstruction-of-a-traction-trebuchet.pdf);
 * its use on the counterweight type is a declared construction transfer. Every
 * solid contributes its volume under the existing composite relative-density
 * premise and drawn total mass. The independent long-thin-bar pendulum's stated
 * arm mass remains its provisional launch approximation.
 */
/**
 * Tarver 1995 p.155's 5/8-inch manila rope, reused as coarse cord stock for
 * both kinds; no strength or counterweight-replica measurement is implied.
 */
export const SIEGE_STRUCTURE_CORD_RADIUS: number =
  ((5 / 8) * AutoMovieArchetypeUnits.INCH) / 2;
