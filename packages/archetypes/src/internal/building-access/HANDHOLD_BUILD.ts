import type { AutoMovieArchetypeHandhold } from "../../models/architecture/structure/AutoMovieArchetypeHandhold";
import { HANDHOLD_LOOP } from "./HANDHOLD_LOOP";

/** The build of a hanging strap, authored but for its loop's height. */
export const HANDHOLD_BUILD: AutoMovieArchetypeHandhold.IBuild = {
  loop: HANDHOLD_LOOP,
  opening: 0.13,
  clamp: 0.004,
  swing: 80,
  give: 90,
};
