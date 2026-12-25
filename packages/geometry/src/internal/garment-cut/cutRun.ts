import type {
  IAutoMovieGarmentDart,
  IAutoMovieGarmentEdge,
  IAutoMovieGarmentPanel,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { ICutRun } from "./ICutRun";
import { cutLength } from "./cutLength";
import { cutMark } from "./cutMark";
import { hypotBinary64 } from "../binary64/binary64Operations";

/**
 * @param near Metres within which two stations share one vertex.
 * @param marks Shares of the run at which drawn lines meet it.
 */
export function cutRun(
  panel: IAutoMovieGarmentPanel,
  edge: IAutoMovieGarmentEdge,
  near: number,
  spacing?: number,
  marks: readonly number[] = [],
): ICutRun {
  const length: number = cutLength(edge.points);
  const darts: IAutoMovieGarmentDart[] = (panel.darts ?? [])
    .filter((dart: IAutoMovieGarmentDart): boolean => dart.edge === edge.id)
    .sort((a: IAutoMovieGarmentDart, b: IAutoMovieGarmentDart): number => a.from - b.from);
  const stations: Map<number, { index: number }> = new Map();
  stations.set(0, { index: -1 });
  stations.set(1, { index: -1 });
  for (const notch of edge.notches ?? []) stations.set(notch.at, { index: -1 });
  if (!spacing || !edge.sampled) {
    let distance: number = 0;
    for (let i: number = 1; i + 1 < edge.points.length; ++i) {
      const a: IAutoMovieVector2 = edge.points[i - 1]!;
      const b: IAutoMovieVector2 = edge.points[i]!;
      distance += hypotBinary64(b.x - a.x, b.y - a.y);
      stations.set(distance / length, { index: -1 });
    }
  }
  let previous: number = -1;
  for (const dart of darts) {
    if (dart.from < previous)
      throw new RangeError(`Overlapping darts on ${edge.id}`);
    stations.set(dart.from, { index: -1 });
    stations.set(dart.to, { index: -1 });
    previous = dart.to;
  }
  const loose = edge.loose ?? [];
  for (const mark of [...marks, ...loose.flatMap(({ from, to }) => [from, to])])
    cutMark({ stations, length, near }, mark);
  return {
    panel: panel.id,
    edge,
    length,
    near,
    spacing,
    darts,
    stations,
    notches: [...(edge.notches ?? [])],
    covered: loose.map(({ from, to }) => [from, to]),
  };
}
