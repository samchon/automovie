import type { ISurfaceGapWorkspace } from "./ISurfaceGapWorkspace";

/** Keep the shortest ways out that lead in different directions, the shortest first. */
export function keepSurfaceExit(
  { exits }: ISurfaceGapWorkspace,
  way: number,
  x: number,
  y: number,
  z: number,
): void {
  for (let at: number = 0; at < exits.length; at += 4) {
    if (exits[at +
      1]! * x + exits[at +
      2]! * y + exits[at +
      3]! * z < ALIKE)
      continue;
    if (exits[at]! <= way) return;
    // The longer one goes, and the new one finds its place.
    exits.splice(at, 4);
    at -= 4;
  }
  let at: number = 0;
  while (at < exits.length && exits[at]! <= way) at += 4;
  exits.splice(at, 0, way, x, y, z);
  if (exits.length > 4 * EXITS) exits.length = 4 * EXITS;
}
/** Directions that are tried at most. */
const EXITS: number = 4;

/** Cosine above which two directions lead to one way out: 26 degrees. */
const ALIKE: number = 0.9;
