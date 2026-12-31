import type {
  IAutoMovieModelShapePattern,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { addScaled } from "../vectors/vector3/addScaled";
import { distance } from "../vectors/vector3/distance";
import { subtract } from "../vectors/vector3/subtract";
import type { INetLine } from "./INetLine";
import type { INetPanel } from "./INetPanel";

/**
 * Follow one string over its panel. It has a station where the surface bends, and at each
 * knot with another family where it is woven or leans on a surface.
 *
 * @param lift How far a woven string passes before or behind the surface, metres; zero
 *   where the strings are not woven.
 */
export function netLine(
  panel: INetPanel,
  families: readonly (INetPanel.IFamily & Pick<IAutoMovieModelShapePattern.IFamily, "offset" | "seat">)[],
  order: number,
  { from, to, closed }: INetPanel.IString,
  lift: number,
): INetLine {
  const { number, knotted, offset = 0, seat } = families[order]!;
  const place = (at: number): IAutoMovieVector2 => at === 1
    ? to
    : { x: from.x + (to.x - from.x) * at, y: from.y + (to.y - from.y) * at };
  /** Where a coordinate is whole along the string, and the whole number. */
  const wholes = (
    read: (place: IAutoMovieVector2) => number,
  ): readonly { readonly at: number; readonly whole: number }[] => {
    const [start, end] = [read(from), read(to)];
    if (
      Math.abs(end - start) <=
      weldDistance(Math.max(1, Math.abs(start), Math.abs(end)))
    )
      return [];
    const found: { at: number; whole: number }[] = [];
    for (
      let whole: number = Math.ceil(Math.min(start, end));
      whole <= Math.max(start, end);
      ++whole
    ) {
      const at: number = (whole - start) / (end - start);
      if (at > SAME && at < 1 - SAME) found.push({ at, whole });
      else if (closed && at <= SAME) found.push({ at: 0, whole });
    }
    return found;
  };
  const own: number = Math.round(number(place(0.5)));
  const knots: readonly IKnot[] = lift === 0 && !knotted ? [] : distinct(
    families.flatMap((other, i): IKnot[] => i === order ? [] : wholes(other.number).map((
      { at, whole },
    ) =>
      ({ at, rise: ((own + whole) % 2 === 0) === (order < i) ? lift : -lift }))));
  const shares: readonly number[] = distinct([
    { at: 0 }, ...panel.bends.flatMap(wholes), ...knots, { at: 1 },
  ]).map(({ at }) => at);
  // Stations and knots are both in increasing order. A ring continues
  // across its seam, while an open string returns to the surface.
  const first = knots[0];
  const last = knots.at(-1);
  const start: IKnot = closed && last
    ? { at: last.at - 1, rise: last.rise } : { at: 0, rise: 0 };
  const end: IKnot = closed && first
    ? { at: first.at + 1, rise: first.rise } : { at: 1, rise: 0 };
  let next = 0;
  const rise = (at: number): number => {
    if (!knots.length) return 0;
    while (next < knots.length && knots[next]!.at < at) ++next;
    const a = knots[next - 1] ?? start;
    const b = knots[next] ?? end;
    return a.rise + (b.rise - a.rise) * ((at - a.at) / (b.at - a.at));
  };
  const stations: INetLine.IStation[] = shares.map((at) =>
    ({ point: panel.at(place(at)), offset: offset + rise(at) }));
  const normals: IAutoMovieVector3[] = shares.slice(1).map((at, i) =>
    panel.normal(place((shares[i]! + at) / 2)),
  );
  return {
    closed,
    normals,
    stations: seat && !closed ? seated(stations, normals, seat) : stations,
  };
}

interface IKnot {
  /** Share of the way along the string. */
  readonly at: number;
  readonly rise: number;
}

/** Shares of one string that are one place. */
const SAME: number = weldDistance(1);

/** In order along the string, the first of those that share a place. */
function distinct<T extends { readonly at: number }>(items: readonly T[]): T[] {
  const kept: T[] = [];
  for (const item of [...items].sort((a, b) => a.at - b.at))
    if (!kept.length || item.at - kept.at(-1)!.at > SAME) kept.push(item);
  return kept;
}

/** Lower both ends, with a station where each descent begins. Its normal is added beside it. */
function seated(
  stations: readonly INetLine.IStation[], normals: IAutoMovieVector3[],
  { length, depth }: IAutoMovieModelShapePattern.ISeat,
): INetLine.IStation[] {
  const ways: number[] = [0];
  for (let i: number = 1; i < stations.length; ++i)
    ways.push(ways[i - 1]! + distance(stations[i - 1]!.point, stations[i]!.point));
  const whole: number = ways.at(-1)!;
  if (!(length > 0 && 2 * length < whole))
    throw new RangeError("The two string seats overlap");
  const laid: INetLine.IStation[] = [...stations];
  for (const way of [length, whole - length]) {
    const i: number = ways.findIndex((end) => end >= way);
    if (ways[i] === way) continue;
    const [a, b] = [laid[i - 1]!, laid[i]!];
    const share: number = (way - ways[i - 1]!) / (ways[i]! - ways[i - 1]!);
    laid.splice(i, 0, {
      point: addScaled(a.point, subtract(b.point, a.point), share),
      offset: a.offset + (b.offset - a.offset) * share,
    });
    ways.splice(i, 0, way);
    normals.splice(i, 0, normals[i - 1]!);
  }
  return laid.map(({ point, offset }, i) => {
    const down: number = Math.max(
      0,
      1 - Math.min(ways[i]!, whole - ways[i]!) / length,
    );
    return { point, offset: offset - depth * down };
  });
}
