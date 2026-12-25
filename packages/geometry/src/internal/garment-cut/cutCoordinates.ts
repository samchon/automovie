import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieVector2,
} from "@automovie/interface";

import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { cutAmount } from "./cutAmount";
import { atan2Binary64, hypotBinary64 } from "../binary64/binary64Operations";

export function cutCoordinates(
  values: ReadonlyMap<string, number>,
  landmarks: ReadonlyMap<string, IAutoMovieVector2>,
): {
  point: (p: IAutoMovieGarmentDeclaration.Point) => IAutoMovieVector2;
  read: (c: IAutoMovieGarmentDeclaration.Coordinate) => number;
} {
  return { point, read };

  function point(p: IAutoMovieGarmentDeclaration.Point): IAutoMovieVector2 {
    if (typeof p !== "string") return { x: read(p.x), y: read(p.y) };
    const result: IAutoMovieVector2 | undefined = landmarks.get(p);
    if (!result) throw new RangeError(`Missing point ${p}`);
    return result;
  }

  function read(c: IAutoMovieGarmentDeclaration.Coordinate): number {
    if (typeof c === "number") return c;
    let total: number = c.at;
    for (const name of Object.keys(c.plus ?? {}).sort(compareCodeUnits))
      total += c.plus![name]! * cutAmount(values, name);
    for (const term of c.of ?? []) {
      const a: IAutoMovieVector2 = point(term.from);
      const b: IAutoMovieVector2 = point(term.to);
      const x: number = b.x - a.x;
      const y: number = b.y - a.y;
      if (term.measure === "angle" && !x && !y)
        throw new RangeError("Coincident points have no direction");
      total += term.times * (term.measure === "distance" ? hypotBinary64(x, y)
        : term.measure === "angle" ? (y === 0 && x < 0 ? 180 : atan2Binary64(y, x) * 180 / Math.PI)
        : term.measure === "x" ? x : y);
    }
    // Own coordinate accumulation can overflow binary64.
    if (Math.abs(total) === Infinity)
      throw new RangeError("Unrepresentable coordinate");
    return total;
  }
}
