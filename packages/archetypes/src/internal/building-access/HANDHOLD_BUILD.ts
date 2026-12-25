import type { AutoMovieArchetypeHandhold } from "../../models/architecture/structure/AutoMovieArchetypeHandhold";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/** The build of a hanging strap, an estimate but for its loop's height. */
export const HANDHOLD_BUILD: AutoMovieArchetypeHandhold.IBuild = {
  // HAPPICH's 200 mm drawing label, the grip at its foot.
  loop: 200 * AutoMovieArchetypeUnits.MILLIMETRE,
  opening: 0.13,
  clamp: 0.004,
  clampWidth: 1.5,
  swing: 80,
  give: 90,
};
