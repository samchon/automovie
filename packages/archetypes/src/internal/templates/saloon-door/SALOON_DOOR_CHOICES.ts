import { SALOON_DOOR_CONSTANTS } from "./SALOON_DOOR_CONSTANTS";
import type { AutoMovieArchetypeSaloonDoor } from "../../../templates/architecture/AutoMovieArchetypeSaloonDoor";

export const SALOON_DOOR_CHOICES = { size: Object.keys(SALOON_DOOR_CONSTANTS.SALOON_DOOR_OPENINGS) as readonly AutoMovieArchetypeSaloonDoor.Opening[] } as const;
