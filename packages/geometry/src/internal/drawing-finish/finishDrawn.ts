import type {
  IAutoMovieMesh,
  IAutoMovieModelDrawingFinish,
} from "@automovie/interface";

import { radialDirections } from "../model-form/radialDirections";
import { roundSegments } from "../model-form/roundSegments";
import type { IFinishCell } from "./IFinishCell";
import type { IFinishRuler } from "./IFinishRuler";
import type { IRoundWall } from "./IRoundWall";
import type { ISectionLoop } from "./ISectionLoop";
import { cellWall } from "./cellWall";
import { loopsMesh } from "./loopsMesh";
import { roundRadiiAt } from "./roundRadiiAt";
import { sectionRings } from "./sectionRings";
import { smoothRows } from "./smoothRows";

const WHOLE = [1, 1] as const;

/** Sections along an axis of the body's cell. */
export function finishDrawn(
  { axis, stations, smooth, hollows = [], bored }: IAutoMovieModelDrawingFinish.IDrawn,
  ruler: IFinishRuler,
  cell: IFinishCell,
): IAutoMovieMesh {
  let known: IAutoMovieModelDrawingFinish.ISection | undefined;
  const sections = stations.map(({ section, scale = WHOLE }) => {
    known = section ?? known;
    if (!known) throw new RangeError("The first station needs a section.");
    return {
      section: known,
      scale: typeof scale === "number" ? [scale, scale] as const : scale,
    };
  });
  if (sections.length < 2)
    throw new RangeError("A drawn form needs two stations.");
  const rings = sectionRings(sections, axis, ruler);
  const rows: readonly ISectionLoop.IRow[] = stations.map(({ at }, k) => ({
    at: ruler.along(at, axis),
    ring: rings[k]!,
  }));
  const [low, high] = [rows[0]!.at, rows.at(-1)!.at];
  const within = (at: number): number => Math.min(high, Math.max(low, at));
  const loops: ISectionLoop[] = hollows.map((
    { section, from, to },
  ): ISectionLoop => {
    const [ring] = sectionRings([{ section, scale: WHOLE }], axis, ruler);
    const ends: readonly number[] = [
      from === undefined ? low : within(ruler.along(from, axis)),
      to === undefined ? high : within(ruler.along(to, axis)),
    ];
    if (ends[0]! >= ends[1]!)
      throw new RangeError("A hollow runs from its lower to its upper end.");
    return { rows: ends.map((at) => ({ at, ring: ring! })) };
  });
  if (bored) {
    if (axis !== "y")
      throw new RangeError("The bore of a part runs along its Y.");
    const bore: readonly IRoundWall.IRow[] = cellWall(cell)?.inner ?? [];
    const { y: height } = cell.middle;
    const heights: number[] = [low, high, ...bore
      .map(({ y }) => y - height).filter((at) => at > low && at < high)].sort((
        a,
        b,
      ) => a - b);
    const bores = bore.length
      ? heights.map((at) => ({ at, ...roundRadiiAt(bore, height + at) }))
      : [];
    const largest: number = Math.max(0, ...bores.flatMap(({ x, z }) => [x, z]));
    if (largest > 0) {
      const round = radialDirections(roundSegments(largest, 360));
      // The first axis of a section along Y is Z, and the second X.
      loops.push({ rows: bores.map(({ at, x, z }) =>
        ({ at, ring: round.map((d) => ({ x: z * d.x, y: x * d.y })) })) });
    }
  }
  return loopsMesh(axis, { rows: smooth ? smoothRows(rows) : rows }, loops);
}
