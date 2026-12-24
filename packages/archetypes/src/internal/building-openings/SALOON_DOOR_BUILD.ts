import type { AutoMovieArchetypeSaloonDoor } from "../../models/architecture/building/AutoMovieArchetypeSaloonDoor";

/**
 * The build of a pair of saloon doors; the room round the leaves is authored.
 *
 * @reference Swinging Cafe Doors, Hardware Info,
 *   https://swingingcafedoors.com/hardware-info: the 125 degrees at which the
 *   standard gravity hinge locks open in either direction.
 */
export const SALOON_DOOR_BUILD: AutoMovieArchetypeSaloonDoor.IBuild = {
  color: "#8a5a2b",
  swing: 125,
  jamb: 0.005,
  meeting: 0.003,
  spring: { stiffness: 7, damping: 0.6, friction: 0.05 },
};
