import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapWorkspace } from "./ISurfaceGapWorkspace";
import { keepSurfaceExit } from "./keepSurfaceExit";
import { reachSurface } from "./reachSurface";
import { turnPlaced } from "./turnPlaced";

/**
 * List the ways in which A leaves B over one pair of parts that cut each other.
 *
 * Over the plane of a triangle A is out when its last place has passed it. A triangle of a volume is
 * left on its outer side, and one of an open surface on either. Two solid parts are left along their
 * own shortest way.
 */
export function listSurfaceExits(
  a: ISurfaceGapBody,
  b: ISurfaceGapBody,
  one: ISeparationCore,
  two: ISeparationCore,
  work: ISurfaceGapWorkspace,
): void {
  const { placed, point, trial: { normal } } = work;
  if (b.cores === null) {
    turnPlaced(
      placed,
      7,
      1,
      two.faces[0]!,
      two.faces[1]!,
      two.faces[2]!,
      point,
    );
    leave(point[0]!, point[1]!, point[2]!, two.faces[3]! + shiftOf(7), 0);
    if (b.holds === "nothing")
      leave(-point[0]!, -point[1]!, -point[2]!, two.faces[7]! - shiftOf(7), 0);
  }
  if (a.cores === null) {
    turnPlaced(
      placed,
      0,
      1,
      one.faces[0]!,
      one.faces[1]!,
      one.faces[2]!,
      point,
    );
    leave(-point[0]!, -point[1]!, -point[2]!, one.faces[3]! + shiftOf(0), 1);
    if (a.holds === "nothing")
      leave(point[0]!, point[1]!, point[2]!, one.faces[7]! - shiftOf(0), 1);
  }
  if (a.cores !== null && b.cores !== null)
    leave(-normal.x, -normal.y, -normal.z, reachSurface(b, 1, work, -normal.x, -normal.y, -normal.z), 0);

  /** Offset that the place of a frame adds to a plane with the normal in `point`. */
  function shiftOf(at: number): number {
    return point[0]! * placed[at]! +
      point[1]! * placed[at +
      1]! +
      point[2]! * placed[at +
      2]!;
  }
  /**
   * @param offset Of the plane along its outer normal, which is the direction for a plane of B and
   *   against it for one of A.
   * @param side 0 where A has to pass the plane, 1 where B has.
   */
  function leave(
    x: number,
    y: number,
    z: number,
    offset: number,
    side: 0 | 1,
  ): void {
    keepSurfaceExit(
      work,
      offset + reachSurface(side === 0 ? a : b, side, work, side === 0 ? -x : x, side === 0 ? -y : y, side === 0 ? -z : z),
      x,
      y,
      z,
    );
  }
}
