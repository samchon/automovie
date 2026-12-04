import type { AutoMovieArchetypeQuadrupedEars } from "../../../animals/AutoMovieArchetypeQuadrupedEars";

import { HORSE } from "./HORSE";
import { profile } from "./profile";
import { DONKEY } from "./DONKEY";

/**
 * The Campolina ear length over its own withers height, with a transferred
 * breadth.
 */
function horse(): AutoMovieArchetypeQuadrupedEars.IProfile {
  const count: number = HORSE.males + HORSE.females;
  const height: number =
    (HORSE.males * HORSE.withers[0] + HORSE.females * HORSE.withers[1]) /
    count;
  const length: number =
    (HORSE.males * HORSE.length[0] + HORSE.females * HORSE.length[1]) / count;
  return profile(height, length, (length * DONKEY.width) / DONKEY.length, {
    x: 0.3,
    y: 1,
    z: 0.1,
  });
}

export { horse as equineEarProfilesHorse };
