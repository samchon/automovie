import type { AutoMovieArchetypeSaloonDoor } from "../../models/architecture/building/AutoMovieArchetypeSaloonDoor";
import { SALOON_DOOR_SWING } from "./SALOON_DOOR_SWING";

/** The build of a pair of saloon doors; the room round the leaves is authored. */
export const SALOON_DOOR_BUILD: AutoMovieArchetypeSaloonDoor.IBuild = {
  color: "#8a5a2b",
  swing: SALOON_DOOR_SWING,
  jamb: 0.005,
  meeting: 0.003,
  spring: { stiffness: 7, damping: 0.6, friction: 0.05 },
};
