import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";

import type { M } from "./M";
import type { Point } from "./Point";
import type { Site } from "./Site";
import type { Turn } from "./Turn";
import { frameAt } from "./frameAt";

/** One rectangular top, pad or support site. */
export function pad(
  size: readonly [M, M],
  at: Point,
  turn?: Turn,
  extra: Partial<Pick<Site, "holds" | "material" | "when">> = {},
  role: "pad" | "top" | "rest" | "inside" | "seat" | "face" | "wear" = "pad",
): Site {
  const input = { frame: frameAt(at, turn), width: size[0], depth: size[1], ...extra };
  if (role === "top") return AutoMovieArchetypeContact.top(input);
  if (role === "rest") return AutoMovieArchetypeContact.rest(input);
  if (role === "inside") return AutoMovieArchetypeContact.inside(input);
  if (role === "seat") return AutoMovieArchetypeContact.seat(input);
  if (role === "face") return AutoMovieArchetypeContact.face(input);
  if (role === "wear") return AutoMovieArchetypeContact.wear(input);
  return AutoMovieArchetypeContact.pad(input);
}
