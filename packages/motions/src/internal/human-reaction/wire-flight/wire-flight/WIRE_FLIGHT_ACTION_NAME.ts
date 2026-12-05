import type { AutoMovieMotionHumanActionKey } from "@automovie/interface";

/*
 * A wire flight along an authored route (`IAutoMovieMotionHumanWireFlight`).
 * The root moves along the route from the entry root through the waypoints to
 * the end by arc length on one minimum-jerk profile (Flash and Hogan 1985), so
 * it starts and ends at rest. Feet planted at the entry stay planted over
 * `LIFT`, a heel rising about its ball once its leg has straightened under the
 * rising body; an entry already in the air plants nothing. The shape blends in
 * over the first quarter of the flight and out over the last, from and back
 * to the quiet stance's joints (`stand.relaxed`). The heading turns the body's
 * front-back line onto the horizontal travel by the shorter turn (a travel
 * behind is flown backward), once the feet have left the floor, by the end of
 * the first quarter.
 *
 * An end at the quiet standing height over the level floor (`stand.root`) is a
 * landing: the route arrives a `LIFT` share early and both feet stand planted
 * on the floor to the end (`ReactionFeet.land`). Any other end is in the air
 * and declares no support, so the next grounded action is refused rather than
 * dropping the body onto an invented floor. No gravity is checked: the flight
 * is staged on wires, and its hover and air steps create no world geometry.
 */
/**
 * The action's name.
 */
export const WIRE_FLIGHT_ACTION_NAME: AutoMovieMotionHumanActionKey = "wireFlight";
