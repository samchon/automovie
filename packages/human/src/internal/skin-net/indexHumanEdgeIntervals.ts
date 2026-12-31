import type { IHumanSurfaceNet } from "../profile-loft/IHumanSurfaceNet";
import type { IHumanEdgeInterval } from "./IHumanEdgeInterval";
import { scanHumanEdgePaths } from "./scanHumanEdgePaths";

/**
 * Read a directed triangle edge after any number of recorded subdivisions.
 * Undefined means an edge outside the split paths. Null means the requested
 * ancestry conflicts or was superseded. Never choose among competing parents.
 */
export function indexHumanEdgeIntervals(
  net: IHumanSurfaceNet,
): (a: number, b: number) => IHumanEdgeInterval | undefined | null {
  const paths = new Map<string, IHumanEdgeInterval | null>();
  const key = (a: number, b: number): string => a < b ? a + "/" + b : b + "/" + a;
  // A later parent can also claim a child which has already been
  // subdivided. Mark those conflicts before propagating either interval.
  scanHumanEdgePaths(net.splits, key, (edge) => paths.set(edge, null));
  const reverse = ({ parent, from, to }: IHumanEdgeInterval): IHumanEdgeInterval =>
    ({ parent, from: to, to: from });
  const read = (a: number, b: number): IHumanEdgeInterval | undefined | null => {
    const span = paths.get(key(a, b));
    return span && a > b ? reverse(span) : span;
  };
  for (const path of net.splits) {
    const n = path.length - 1;
    const a = path[0]!, b = path[n]!;
    const span = read(a, b);
    const root: IHumanEdgeInterval | null = span === undefined
      ? { parent: [a, b], from: 0, to: 1 }
      : span;
    paths.set(key(a, b), null);
    for (let i = 1; i <= n; ++i) {
      const start = path[i - 1]!, end = path[i]!;
      const id = key(start, end);
      if (!root || start === end || paths.has(id)) {
        paths.set(id, null);
        continue;
      }
      const from = root.from + (root.to - root.from) * (i - 1) / n;
      const to = i === n ? root.to : root.from + (root.to - root.from) * i / n;
      // A rounded knot can coincide with its neighbour after repeated
      // subdivisions. Its descendants cannot recover a directed span.
      if (root.from < root.to ? from >= to : from <= to) {
        paths.set(id, null);
        continue;
      }
      const child = { parent: root.parent, from, to };
      paths.set(id, start < end ? child : reverse(child));
    }
  }
  return read;
}
