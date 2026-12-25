import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * The tack's own sizes where the author states none, metres; the neck strap's is
 * a share and the girth's an angle in degrees.
 *
 * Read: the tree's broad and waist widths (L'Arconnerie Francaise's jumping and
 * dressage trees), its panel gap (Stuebben's jumping saddle), the iron's height
 * and eye (AJ Tack's Fillis,
 * ajtack.com/products/aj-tack-stainless-steel-fillis-stirrup-irons), the lead's
 * 5/8 in (a Weaver Leather cotton lead, retailer listings) and the breeching's
 * inch behind the buttocks (FM 25-7 par. 13c(1), p. 31). All others are
 * estimates.
 */
export const EQUINE_FITTINGS: Readonly<AutoMovieArchetypeEquine.IFittings> = {
  tree: {
    deck: 0.04,
    broad: 0.26,
    twist: 0.125,
    channel: 0.05,
    gripRadius: 0.015,
    gripHalf: 0.06,
    gripRise: 0.03,
    bar: 0.05,
    barHeight: 0.03,
  },
  stirrup: {
    height: 4.5 * AutoMovieArchetypeUnits.INCH,
    eye: 1.25 * AutoMovieArchetypeUnits.INCH,
    depth: 0.05,
    thickness: 0.01,
    base: 0.5,
    steel: 0.005,
    leather: 0.008,
    clear: 0.03,
  },
  reins: { ring: 0.05, apart: 0.08, rise: 0.15, short: 0.1 },
  lead: {
    diameter: (5 / 8) * AutoMovieArchetypeUnits.INCH,
    ring: { x: 0.03, z: -0.05 },
    hand: { x: 0.25, y: -0.35, z: -0.05 },
  },
  side: {
    thickness: 0.04,
    fixed: 0.025,
    fixedFrom: -0.06,
    fixedTo: -0.02,
    hold: 0.08,
    leaping: 0.02,
    leapingFrom: { x: 0.1, y: -0.01, z: -0.16 },
    leapingTo: { x: 0.17, y: -0.06, z: -0.08 },
    spine: 0.02,
    bar: -0.12,
    barHeight: 0.02,
  },
  surcingle: {
    width: 0.3,
    thickness: 0.03,
    depth: 0.1,
    grip: 0.015,
    post: 0.012,
    seat: 0.03,
  },
  trick: {
    horn: 0.015,
    hold: 0.08,
    handhold: 0.1,
    strap: 0.008,
    loop: 0.1,
    clear: 0.03,
  },
  harness: { blinker: 0.01, neckStrap: 1 / 3, girth: 60, bit: 0.5, tug: 2 },
  pack: { breeching: 1 * AutoMovieArchetypeUnits.INCH },
};
