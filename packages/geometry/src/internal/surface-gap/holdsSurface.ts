import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapWorkspace } from "./ISurfaceGapWorkspace";
import { belowTriangles } from "./belowTriangles";
import { insideTriangles } from "./insideTriangles";

/**
 * Whether a part of one surface lies in the volume of the other, for two whose surfaces do not
 * cut each other. One point of each connected part tells it for the whole part.
 */
export function holdsSurface(
  a: ISurfaceGapBody,
  b: ISurfaceGapBody,
  { relative: m }: ISurfaceGapWorkspace,
): boolean {
  if (b.holds !== "nothing")
    for (let at: number = 0; at < a.seeds.length; at += 3) {
      const x: number = a.seeds[at]! -
        m[9]!, y: number = a.seeds[at +
        1]! -
        m[10]!, z: number = a.seeds[at +
        2]! -
        m[11]!;
      if (
        holds(b, m[0]! * x + m[3]! * y + m[6]! * z, m[1]! * x + m[4]! * y + m[7]! * z, m[2]! * x + m[5]! * y + m[8]! * z)
      )
        return true;
    }
  if (a.holds !== "nothing")
    for (let at: number = 0; at < b.seeds.length; at += 3) {
      const x: number = b.seeds[at]!, y: number = b.seeds[at +
        1]!, z: number = b.seeds[at +
        2]!;
      if (
        holds(a, m[0]! * x + m[1]! * y + m[2]! * z + m[9]!, m[3]! * x + m[4]! * y + m[5]! * z + m[10]!, m[6]! * x + m[7]! * y + m[8]! * z + m[11]!)
      )
        return true;
    }
  return false;
}

function holds(
  body: ISurfaceGapBody,
  x: number,
  y: number,
  z: number,
): boolean {
  return body.holds === "ground"
    ? belowTriangles(body, x, y, z)
    : insideTriangles(body, x, y, z);
}
