import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { blockSolid } from "../mechanism/blockSolid";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";

/**
 * An upright board with rectangular openings one above another, as the boards between and beside
 * them.
 *
 * @param name The first part of the name of each board.
 * @param low Its corner with the lesser coordinates.
 * @param high Its corner opposite to that one.
 * @param openings Each opening by its middle, its width and its height, metres, the lowest first.
 *   Without `across` it is as wide as the board.
 * @param weight The weight of each of the boards that it is made of.
 */
export function piercedBoard(
  material: IPartSolid["material"],
  name: string,
  low: PartPoint,
  high: PartPoint,
  openings: readonly Readonly<{
    y: PartMeasure;
    height: PartMeasure;
    across?: Readonly<{ x: PartMeasure; width: PartMeasure }>;
  }>[],
  weight: Readonly<Pick<IPartSolid, "weight">>,
): Readonly<Record<string, IPartSolid>> {
  const [west, floor, back] = low;
  const [east, top, front] = high;
  const boards: Record<string, IPartSolid> = {};
  const board = (id: string, from: readonly PartMeasure[], to: readonly PartMeasure[]): void => {
    boards[`${name}${id}`] = blockSolid(
      material,
      [from[0]!, from[1]!, back],
      [to[0]!, to[1]!, front],
      weight,
    );
  };
  let sill: PartMeasure = floor;
  openings.forEach(({ y, height, across }, index) => {
    const under: PartMeasure = minus(y, times(0.5, height));
    const over: PartMeasure = plus(y, times(0.5, height));
    board(`Rail${index}`, [west, sill], [east, under]);
    if (across !== undefined) {
      const half: PartMeasure = times(0.5, across.width);
      board(`Right${index}`, [west, under], [minus(across.x, half), over]);
      board(`Left${index}`, [plus(across.x, half), under], [east, over]);
    }
    sill = over;
  });
  board(`Rail${openings.length}`, [west, sill], [east, top]);
  return boards;
}
