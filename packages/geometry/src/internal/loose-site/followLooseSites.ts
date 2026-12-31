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
 * Transfer several sites through the same ordered changes of one loose part.
 * Each block shares its old and new shapes, incidence and origin tables.
 * The output is in site order and each history is in block order.
 */
export function followLooseSites(
  matter: ILooseMatter,
  sites: readonly {
    readonly points: readonly IAutoMovieRigSiteOnLoose.IPoint[];
    readonly rotation?: IAutoMovieQuaternion | undefined;
  }[],
  blocks: readonly ILooseBlock[],
): readonly (readonly (ILooseSite | null)[])[] {
  if (!sites.length || !blocks.length) return sites.map(() => []);
  const histories = sites.map(() => new Array<ILooseSite | null>(blocks.length).fill(null));
  const active = new Set<{
    carried: ICarried;
    readonly rotation: IAutoMovieQuaternion;
    readonly history: (ILooseSite | null)[];
    site?: ILooseSite;
  }>();
  for (const [index, { points, rotation }] of sites.entries())
    active.add({
      carried: {
        points: points.map(({ index: point }) => point),
        weights: points.map(({ weight }) => weight),
      },
      rotation: rotation ?? AutoMovieGeometryQuaternion.identity(),
      history: histories[index]!,
    });
  const initial = layLooseShape(matter, null, null, 0);
  let shape = sites.length > 1 || blocks.some((block) => block.from || block.cells)
    ? indexed(initial)
    : initial;
  for (const [i, block] of blocks.entries()) {
    const changed = block.from || block.cells;
    const width = block.from ? block.from.points.length / block.points : 0;
    const next = changed ? indexed(layLooseShape(matter, shape, block, width)) : shape;
    const transfer = changed ? carryLooseSite(shape, next, block, width) : undefined;
    for (const activeSite of active) {
      if (transfer) {
        const carried = transfer(activeSite.carried);
        if (!carried) {
          active.delete(activeSite);
          continue;
        }
        activeSite.carried = carried;
        activeSite.site = readSite(next, carried, activeSite.rotation);
      }
      activeSite.site ??= readSite(next, activeSite.carried, activeSite.rotation);
      activeSite.history[i] = activeSite.site;
    }
    if (!active.size) break;
    shape = next;
  }
  return histories;
}

/** Reuse incidence across changes of positions alone. Build it on first demand. */
function indexed(shape: ILooseShape): ILooseShape {
  if (shape.incident) return shape;
  const { cells, size } = shape;
  let offsets: Map<number, number[]> | undefined;
  return {
    ...shape,
    incident(points) {
      if (!offsets) {
        offsets = new Map();
        for (let first = 0; first < cells.length; first += size)
          for (let k = first; k < first + size; ++k) {
            const point = cells[k]!;
            const list = offsets.get(point);
            if (list) list.push(first);
            else offsets.set(point, [first]);
          }
      }
      const found = new Set<number>();
      for (const point of points)
        for (const first of offsets.get(point) ?? []) found.add(first);
      return [...found].sort((a, b) => a - b);
    },
  };
}

/** Gather the points that are read of a shape. The neighbours are the corners of the cells that a carrying point belongs to. */
function readSite(
  { rest, cells, size, incident }: ILooseShape,
  { points, weights }: ICarried,
  rotation: IAutoMovieQuaternion,
): ILooseSite {
  const support = new Set(points);
  const read = new Set(support);
  const adjacent: number[] = [];
  const starts = incident?.(points);
  for (let i = 0; i < (starts?.length ?? cells.length / size); ++i) {
    const first = starts ? starts[i]! : i * size;
    if (!starts) {
      let k = first;
      while (k < first + size && !support.has(cells[k]!)) ++k;
      if (k === first + size) continue;
    }
    if (size === 2) adjacent.push(first);
    for (let k = first; k < first + size; ++k) read.add(cells[k]!);
  }
  const numbers: Int32Array = Int32Array.from(read).sort((a, b) => a - b);
  const slots = new Map<number, number>();
  numbers.forEach((point, i) => slots.set(point, i));
  const shares: Float64Array = new Float64Array(numbers.length);
  points.forEach((point, index) => {
    const slot = slots.get(point)!;
    shares[slot] = shares[slot]! + weights[index]!;
  });
  let tangent: Float64Array | null = null;
  if (size === 2) {
    tangent = new Float64Array(numbers.length);
    // From the neighbour before a point to that behind it. An end of the cord is its own neighbour.
    // Every omitted edge has zero weight at both ends.
    for (const first of adjacent) {
      const from = slots.get(cells[first]!)!;
      const to = slots.get(cells[first + 1]!)!;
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
