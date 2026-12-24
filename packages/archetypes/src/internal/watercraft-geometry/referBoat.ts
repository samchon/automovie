import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import { BOAT_RECIPE_CANOE } from "./BOAT_RECIPE_CANOE";
import { BOAT_RECIPE_LAUNCH } from "./BOAT_RECIPE_LAUNCH";
import { BOAT_RECIPE_LOCK } from "./BOAT_RECIPE_LOCK";
import { BOAT_RECIPE_RAIL } from "./BOAT_RECIPE_RAIL";
import { BOAT_RECIPE_ROWBOAT } from "./BOAT_RECIPE_ROWBOAT";
import { BOAT_RECIPE_SIZES } from "./BOAT_RECIPE_SIZES";
import { BOAT_RECIPE_THWART } from "./BOAT_RECIPE_THWART";
import { BOAT_RECIPE_TRANSOM } from "./BOAT_RECIPE_TRANSOM";
import type { IBoatForm } from "./IBoatForm";

type Reference = Readonly<Partial<Record<AutoMovieArchetypeBoat.Dimension, number>>>;

const HULL: Reference = {
  bottomBoard: BOAT_RECIPE_SIZES.bottom,
  plank: BOAT_RECIPE_SIZES.plank,
  post: BOAT_RECIPE_SIZES.post,
  rail: BOAT_RECIPE_RAIL,
  floorWidth: BOAT_RECIPE_SIZES.floor.beam,
  floorLength: BOAT_RECIPE_SIZES.floor.length,
  floorBoard: BOAT_RECIPE_SIZES.floor.thickness,
  thwartDepth: BOAT_RECIPE_THWART,
  seatBoard: BOAT_RECIPE_SIZES.seat,
  ledge: BOAT_RECIPE_SIZES.ledge,
};

const TRANSOM: Reference = {
  transomWidth: BOAT_RECIPE_TRANSOM,
  transomBoard: BOAT_RECIPE_SIZES.transom,
};

/**
 * An oar's own sizes, metres and degrees.
 *
 * The loom is Fyne Boat Kits' standard oar, 44 mm
 * (https://fyneboatkits.co.uk/accessories/oars/oars-standard), and the handle
 * Angus Rowboats' oar plan, 1.25 in finished
 * (https://cdn.shopify.com/s/files/1/1566/1423/files/oarplansfinalsmall.pdf). The
 * others are authored. A horned lock turns freely in its socket; the sweep ends
 * where the loom still passes over the rail.
 */
const OAR: Reference = {
  lock: BOAT_RECIPE_LOCK,
  loom: 0.044,
  gripDiameter: 1.25 * AutoMovieArchetypeUnits.INCH,
  gripLength: 0.12,
  bladeThickness: 0.012,
  bladeClear: 0.1,
  oarSweep: 70,
};

/** What each way of moving a boat adds to its hull. */
const ROWING: Readonly<Record<IBoatForm["rowing"], Reference>> = {
  sculls: {
    ...OAR,
    // The two handles overlap amidships by twice 2 in; this step at the locks
    // carries one over the other.
    lockStep: 0.05,
    forwardThwart: BOAT_RECIPE_ROWBOAT.forward,
    sternThwart: BOAT_RECIPE_ROWBOAT.stern,
  },
  sweeps: {
    ...OAR,
    lockStep: 0,
    lockAft: 0.3,
    bladeLength: 0.75,
    bladeWidth: 0.14,
    thwarts: BOAT_RECIPE_LAUNCH.thwarts,
    thwartRoom: BOAT_RECIPE_LAUNCH.room,
    thwartBelow: BOAT_RECIPE_LAUNCH.below,
  },
  paddles: {
    bowSeatAhead: BOAT_RECIPE_CANOE.bow,
    sternSeatAstern: BOAT_RECIPE_CANOE.stern,
  },
};

/**
 * The size of each part of an open boat whose maker publishes none, where its author
 * states no other. All are authored unless the constant they are taken from names a
 * source.
 */
export function referBoat({ stern, rowing }: IBoatForm): Reference {
  return { ...HULL, ...(stern === "transom" ? TRANSOM : {}), ...ROWING[rowing] };
}
