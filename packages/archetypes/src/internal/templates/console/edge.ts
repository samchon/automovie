import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";

import type { M } from "./M";
import type { Point } from "./Point";
import type { Site } from "./Site";
import type { Turn } from "./Turn";
import { frameAt } from "./frameAt";

/** One edge span along local +X. */
export function edge(length: M, at: Point, turn?: Turn): Site {
  return AutoMovieArchetypeContact.edge({ frame: frameAt(at, turn), length });
}
