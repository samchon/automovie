import type {
  IAutoMovieQuaternion,
  IAutoMovieRigSiteOnLoose,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import type { ICarried } from "./ICarried";
import type { ILooseBlock } from "./ILooseBlock";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseShape } from "./ILooseShape";
import type { ILooseSite } from "./ILooseSite";
import { carryLooseSite } from "./carryLooseSite";
import { layLooseShape } from "./layLooseShape";

/**
 * Follow a site through all that is cut, torn or joined in the loose part that carries it.
 *
 * @param matter The part as its rig states it.
 * @param carried The points of the rig that carry the site.
 * @param blocks The changes in the order of time. One that states neither where its points
 *   come from nor cells changes nothing.
 * @param rotation Attitude of the site at rest, in the axes of the part.
 * @returns What is read of each block, `null` from the block on in which nothing at the site
 *   was left.
 */
export function followLooseSite(
  matter: ILooseMatter,
  carried: readonly IAutoMovieRigSiteOnLoose.IPoint[],
  blocks: readonly ILooseBlock[],
  rotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.identity(),
): readonly (ILooseSite | null)[] {
  let shape: ILooseShape = layLooseShape(matter, null, null, 0);
  let own: ICarried | null = {
    points: carried.map(({ index }) => index),
    weights: carried.map(({ weight }) => weight),
  };
  let site: ILooseSite | null = readSite(shape, own, rotation);
  return blocks.map((block: ILooseBlock): ILooseSite | null => {
    if (!block.from && !block.cells) return site;
    // A block uses four origins per point only if some point needs all four.
    const width: number = block.from ? block.from.points.length / block.points : 0;
    const next: ILooseShape = layLooseShape(matter, shape, block, width);
    own = own && carryLooseSite(shape, next, block, width, own);
    shape = next;
    site = own && readSite(shape, own, rotation);
    return site;
  });
}

/** Gather the points that are read of a shape. The neighbours are the corners of the cells that a carrying point belongs to. */
function readSite(
  { rest, cells, size }: ILooseShape,
  { points, weights }: ICarried,
  rotation: IAutoMovieQuaternion,
): ILooseSite {
  const read: Set<number> = new Set(points);
  for (let first: number = 0; first < cells.length; first += size) {
    const cell: readonly number[] = Array.from(
      { length: size },
      (_, corner) => cells[first + corner]!,
    );
    if (cell.some((corner) => points.includes(corner)))
      for (
      const corner of
      cell
    )
      read.add(corner);
  }
  const numbers: Int32Array = Int32Array.from(read).sort((a, b) => a - b);
  const shares: Float64Array = new Float64Array(numbers.length);
  points.forEach((point, index) => {
    shares[numbers.indexOf(point)] = shares[numbers.indexOf(point)]! + weights[index]!;
  });
  let tangent: Float64Array | null = null;
  if (size === 2) {
    tangent = new Float64Array(numbers.length);
    // From the neighbour before a point to that behind it. An end of the cord is its own neighbour.
    for (let first: number = 0; first < cells.length; first += size) {
      const [from, to] = [
        numbers.indexOf(cells[first]!),
        numbers.indexOf(cells[first + 1]!),
      ];
      if (from < 0 || to < 0) continue;
      const share: number = shares[from]! + shares[to]!;
      tangent[from] = tangent[from]! - share;
      tangent[to] = tangent[to]! + share;
    }
  }
  return {
    points: numbers,
    weights: shares,
    tangent,
    rotation,
    rest: Float64Array.from(
      { length: 3 * numbers.length },
      (_, at) => rest[3 * numbers[Math.floor(at / 3)]! + (at % 3)]!,
    ),
  };
}
