import type { AutoMovieArchetypeQuadruped } from "../../models/animals/domestic/AutoMovieArchetypeQuadruped";
import { kindsOf } from "../authored-measures/kindsOf";

/** Every kind, for a caller that reads one at run time. */
export const QUADRUPED_KINDS: readonly AutoMovieArchetypeQuadruped.Kind[] = kindsOf<AutoMovieArchetypeQuadruped.Kind>(
  {
    horse: true,
    pony: true,
    donkey: true,
    mule: true,
    dog: true,
    cat: true,
    ox: true,
    camel: true,
    deer: true,
  },
);
