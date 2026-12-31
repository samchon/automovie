import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

type Point = AutoMovieVector3Tuple;

interface IEnd {
  readonly start: boolean;
  readonly other: number;
  readonly handle: Point;
  readonly fitted: boolean;
}

/**
 * Continue successive cubics through their common trim point. Compute
 * both directions from the same landed endpoints before either curve is
 * changed. A prescribed return owns its tangent. A crease, branch or
 * reversal has no common derivative and keeps its separate handles.
 */
export function sharedHumanJoinTangents(
  bands: Iterable<{ readonly lines: Point[][]; readonly sites: (readonly number[])[] }>,
  fitted: ReadonlySet<readonly number[]>,
  landed: Uint8Array,
  fixed: Uint8Array,
  position: (id: number) => Point,
): ReadonlyMap<number, Point> {
  const ends = new Map<number, IEnd[]>();
  const append = (id: number, end: IEnd): void => {
    const list = ends.get(id);
    if (list) list.push(end);
    else ends.set(id, [end]);
  };
  for (const { sites, lines } of bands) {
    for (let i: number = 0; i < sites.length; ++i) {
      const line = sites[i]!, controls = lines[i]!;
      const a = line[0]!, b = line[line.length - 1]!;
      append(a, { start: true, other: b, handle: AutoMovieGeometrySolidVector.sub(controls[1]!, controls[0]!), fitted: fitted.has(line) });
      append(b, { start: false, other: a, handle: AutoMovieGeometrySolidVector.sub(controls[3]!, controls[2]!), fitted: fitted.has(line) });
    }
  }
  const common = new Map<number, Point>();
  for (const [id, list] of ends) {
    if (list.length !== 2 || fixed[id] || landed[id] !== 1) continue;
    const incoming = list.find((end) => !end.start);
    const outgoing = list.find((end) => end.start);
    if (!incoming || !outgoing || landed[incoming.other] !== 1 || landed[outgoing.other] !== 1) continue;
    if (AutoMovieGeometrySolidVector.dot(incoming.handle, outgoing.handle) <= 0) continue;
    const tangent: Point = !incoming.fitted ? incoming.handle : !outgoing.fitted ? outgoing.handle
      : AutoMovieGeometrySolidVector.sub(position(outgoing.other), position(incoming.other));
    if (AutoMovieGeometrySolidVector.dot(tangent, incoming.handle) > 0 && AutoMovieGeometrySolidVector.dot(tangent, outgoing.handle) > 0) common.set(id, tangent);
  }
  return common;
}
