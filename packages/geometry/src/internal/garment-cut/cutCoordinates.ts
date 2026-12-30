import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieVector2,
} from "@automovie/interface";

import { atan2Binary64, hypotBinary64 } from "../binary64/binary64Operations";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import type { ICutChart } from "./ICutChart";
import { cutAmount } from "./cutAmount";

/** @param chart What is known of the piece that is read. Absent: nothing of any piece. */
export function cutCoordinates(
  values: ReadonlyMap<string, number>,
  chart?: Pick<ICutChart, "landmarks" | "headings">,
): {
  point: (p: IAutoMovieGarmentDeclaration.Point) => IAutoMovieVector2;
  read: (c: IAutoMovieGarmentDeclaration.Coordinate) => number;
} {
  return { point, read };

  function point(p: IAutoMovieGarmentDeclaration.Point): IAutoMovieVector2 {
    if (typeof p !== "string") return { x: read(p.x), y: read(p.y) };
    const result: IAutoMovieVector2 | undefined = chart?.landmarks.get(p);
    if (!result) throw new RangeError(`Missing point ${p}`);
    return result;
  }

  function read(c: IAutoMovieGarmentDeclaration.Coordinate): number {
    if (typeof c === "number") return c;
    let total: number = c.at;
    for (const name of Object.keys(c.plus ?? {}).sort(compareCodeUnits))
      total += cutAmount(values, c.plus![name]!) * cutAmount(values, name);
    for (const term of c.of ?? []) {
      if (term.measure === "heading") {
        const way: IAutoMovieVector2 | undefined = chart?.headings.get(term.at);
        if (!way) throw new RangeError(`Missing point ${term.at} on a curve`);
        total += cutAmount(values, term.times) * turn(way.x, way.y);
        continue;
      }
      const a: IAutoMovieVector2 = point(term.from);
      const b: IAutoMovieVector2 = point(term.to);
      const x: number = b.x - a.x;
      const y: number = b.y - a.y;
      total += cutAmount(values, term.times) * (term.measure === "distance" ? hypotBinary64(x, y)
        : term.measure === "angle" ? turn(x, y)
        : term.measure === "x" ? x : y);
    }
    // Own coordinate accumulation can overflow binary64.
    if (Math.abs(total) === Infinity)
      throw new RangeError("Unrepresentable coordinate");
    return total;
  }
}

/** Degrees counterclockwise from `+X`, above -180 and at most 180. */
function turn(x: number, y: number): number {
  if (!x && !y) throw new RangeError("Coincident points have no direction");
  return y === 0 && x < 0 ? 180 : atan2Binary64(y, x) * 180 / Math.PI;
}
