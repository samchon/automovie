import { VALVE_CONSTANTS } from "./VALVE_CONSTANTS";
import type { AutoMovieArchetypeValve } from "../../../templates/architecture/AutoMovieArchetypeValve";

export const VALVE_CHOICES = { model: Object.keys(VALVE_CONSTANTS.VALVE_MODELS) as readonly AutoMovieArchetypeValve.Model[] } as const;
