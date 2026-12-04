import type { AutoMovieArchetypeQuadrupedEars } from "../../../animals/AutoMovieArchetypeQuadrupedEars";

import { profile } from "./profile";
import { DONKEY } from "./DONKEY";

/** The male Halari ear reference at the current donkey's height. */
function donkey(): AutoMovieArchetypeQuadrupedEars.IProfile {
  return profile(DONKEY.withers, DONKEY.length, DONKEY.width);
}

export { donkey as equineEarProfilesDonkey };
