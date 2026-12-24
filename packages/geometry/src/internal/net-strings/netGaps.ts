import type { IAutoMovieModelShapePattern } from "@automovie/interface";

/**
 * How many equal gaps a family has over a width in metres.
 *
 * @param spread How many panels the strings of one end start over, which exceeds one
 *   where they lean.
 */
export function netGaps(
  { pitch, gaps }: IAutoMovieModelShapePattern.IFamily,
  width: number,
  spread: number = 1,
): number {
  if ((pitch === undefined) === (gaps === undefined))
    throw new RangeError("A family of strings has either a pitch or a number of gaps");
  const count: number = gaps ?? Math.ceil(width / pitch!);
  if (!(Number.isSafeInteger(count) && count > 0))
    throw new RangeError("The strings must have a positive representable number of gaps");
  // Six quads of two triangles on every string, three numbers to a corner.
  if ((count + 1) * spread * 6 * 18 > 0xffffffff)
    throw new RangeError("The net positions exceed array capacity");
  return count;
}
