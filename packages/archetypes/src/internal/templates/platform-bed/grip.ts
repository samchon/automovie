import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";

import type { M } from "./M";
import type { Point } from "./Point";
import type { Site } from "./Site";
import type { Turn } from "./Turn";
import { frameAt } from "./frameAt";

/** One handhold grip along local +X. */
export function grip(length: M, radius: M, at: Point, turn?: Turn): Site {
  return AutoMovieArchetypeContact.grip({ frame: frameAt(at, turn), length, radius });
}
