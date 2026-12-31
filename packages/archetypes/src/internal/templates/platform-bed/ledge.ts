import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";

import type { M } from "./M";
import type { Point } from "./Point";
import type { Site } from "./Site";
import type { Turn } from "./Turn";
import { frameAt } from "./frameAt";

/** One ledge span along local +X. */
export function ledge(length: M, thickness: M, at: Point, turn?: Turn): Site {
  return AutoMovieArchetypeContact.ledge({ frame: frameAt(at, turn), length, thickness });
}
