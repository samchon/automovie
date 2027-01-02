import { SIGN_POST_CONSTANTS } from "./SIGN_POST_CONSTANTS";
import type { AutoMovieArchetypeSignPost } from "../../../templates/architecture/AutoMovieArchetypeSignPost";

export const SIGN_POST_CHOICES = { model: Object.keys(SIGN_POST_CONSTANTS.SIGN_POST_MODELS) as readonly AutoMovieArchetypeSignPost.Model[] } as const;
