import { TRAFFIC_CONE_CONSTANTS } from "./TRAFFIC_CONE_CONSTANTS";
import type { AutoMovieArchetypeTrafficCone } from "../../../templates/architecture/AutoMovieArchetypeTrafficCone";

export const TRAFFIC_CONE_CHOICES = { model: Object.keys(TRAFFIC_CONE_CONSTANTS.TRAFFIC_CONE_MODELS) as readonly AutoMovieArchetypeTrafficCone.Model[] } as const;
