import type { IPartSolid } from "./IPartSolid";
import type { PartFinish } from "./PartFinish";
import type { PartMeasure } from "./PartMeasure";
import type { PartPoint } from "./PartPoint";
import { blockSolid } from "./blockSolid";
import { minus } from "./minus";
import { plus } from "./plus";

/** One closed side of a case; `left` is on `+X` and `front` on `+Z`. */
type CaseWall = "left" | "right" | "bottom" | "roof" | "back" | "front";

/**
 * The boards of a hollow upright case, each under the name of its side.
 *
 * The left and the right stand the whole height and depth, the back and the front stand between
 * them, and the bottom and the roof lie between all four.
 *
 * @param low The outer corner with the lesser coordinates.
 * @param high The outer corner opposite to it.
 * @param wall The thickness of every board, metres.
 * @param walls The sides that are closed.
 */
export function caseSolids(
  material: IPartSolid["material"],
  low: PartPoint,
  high: PartPoint,
  wall: PartMeasure,
  walls: readonly CaseWall[],
  options: PartFinish = {},
): Readonly<Record<string, IPartSolid>> {
  const has = (side: CaseWall): boolean => walls.includes(side);
  const [west, floor, rear] = low;
  const [east, top, fore] = high;
  const right: PartMeasure = has("right") ? plus(west, wall) : west;
  const left: PartMeasure = has("left") ? minus(east, wall) : east;
  const back: PartMeasure = has("back") ? plus(rear, wall) : rear;
  const front: PartMeasure = has("front") ? minus(fore, wall) : fore;
  const corners: Readonly<Record<CaseWall, readonly [PartPoint, PartPoint]>> = {
    left: [[left, floor, rear], high],
    right: [low, [right, top, fore]],
    back: [
      [right, floor, rear],
      [left, top, back],
    ],
    front: [
      [right, floor, front],
      [left, top, fore],
    ],
    bottom: [
      [right, floor, back],
      [left, plus(floor, wall), front],
    ],
    roof: [
      [right, minus(top, wall), back],
      [left, top, front],
    ],
  };
  return Object.fromEntries(
    walls.map((side) => [side, blockSolid(material, ...corners[side], options)]),
  );
}
