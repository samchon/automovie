import type {
  IAutoMovieMesh,
  IAutoMovieModelDrawingFinish,
  IAutoMovieVector2,
} from "@automovie/interface";

import { CREATE_CONSTRUCTION_PROFILE_GRID_CELLS } from "../construction-profile/CREATE_CONSTRUCTION_PROFILE_GRID_CELLS";
import { prepareScaleProfile } from "../model-form/prepareScaleProfile";
import { radialDirections } from "../model-form/radialDirections";
import { roundSegments } from "../model-form/roundSegments";
import type { IFinishCell } from "./IFinishCell";
import type { IFinishRuler } from "./IFinishRuler";
import type { IRoundWall } from "./IRoundWall";
import type { ISectionLoop } from "./ISectionLoop";
import { SECTION_AXES } from "./SECTION_AXES";
import { cellWall } from "./cellWall";
import { loopsMesh } from "./loopsMesh";
import { roundRadiiAt } from "./roundRadiiAt";
import { sectionRings } from "./sectionRings";
import { smoothRows } from "./smoothRows";

const WHOLE = [1, 1] as const;

/** Sections along an axis of the body's cell. */
export function finishDrawn(
  { axis, stations, smooth, hollows = [], bored, scale: profile }: IAutoMovieModelDrawingFinish.IDrawn,
  ruler: IFinishRuler,
  cell: IFinishCell,
): IAutoMovieMesh {
  for (const { repeat } of hollows)
    if (repeat && (!Number.isSafeInteger(repeat.count) || repeat.count < 1 || repeat.count > 0xffff_ffff))
      throw new RangeError("A hollow row needs a positive 32-bit unsigned integer count.");
  let known: IAutoMovieModelDrawingFinish.ISection | undefined;
  const factor = profile && prepareScaleProfile(profile);
  const sections = stations.map(({ at, section, scale = WHOLE }) => {
    known = section ?? known;
    if (!known) throw new RangeError("The first station needs a section.");
    let resolved = known;
    if (profile && factor) {
      if (known.type !== "ellipse" || (profile.axis !== "u" && profile.axis !== "v"))
        throw new RangeError("A drawn scale profile needs an ellipse and a section axis");
      const share = typeof at === "number" ? at : at[0] + 0.5 * (at[1] * ruler.unit / ruler.half[axis]);
      const by = factor(share);
      const [u, v] = known.half ?? WHOLE;
      const scaled = (size: IAutoMovieModelDrawingFinish.Measure): IAutoMovieModelDrawingFinish.Measure =>
        typeof size === "number" ? size * by : [size[0] * by, size[1] * by];
      resolved = { ...known, half: profile.axis === "u" ? [scaled(u), v] : [u, scaled(v)] };
    }
    return {
      section: resolved,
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
  const loops: ISectionLoop[] = [];
  let cells: number = 0;
  for (const { section, from, to, repeat } of hollows) {
    const ends: readonly number[] = [
      from === undefined ? low : within(ruler.along(from, axis)),
      to === undefined ? high : within(ruler.along(to, axis)),
    ];
    if (ends[0]! >= ends[1]!)
      throw new RangeError("A hollow runs from its lower to its upper end.");
    const ring: readonly IAutoMovieVector2[] = sectionRings([{ section, scale: WHOLE }], axis, ruler)[0]!;
    const count: number = repeat?.count ?? 1;
    // Charge both end rings and their closing vertices before allocating the copies.
    cells += count * ends.length * (ring.length + 1);
    if (cells > CREATE_CONSTRUCTION_PROFILE_GRID_CELLS)
      throw new RangeError(`Drawing work budget exceeded (${cells} cells, maximum ${CREATE_CONSTRUCTION_PROFILE_GRID_CELLS}).`);
    loops.push({ rows: ends.map((at) => ({ at, ring })) });
    if (!repeat || count === 1) continue;
    const [first, second] = SECTION_AXES[axis];
    const dx: number = ruler.across(repeat.step[0], first);
    const dy: number = ruler.across(repeat.step[1], second);
    for (let i: number = 1; i < count; ++i) {
      const u: number = dx * i;
      const v: number = dy * i;
      // Converting a step to metres and accumulating it can overflow binary64.
      if (Math.abs(u) === Infinity || Math.abs(v) === Infinity)
        throw new RangeError("A hollow displacement overflowed.");
      const copy: IAutoMovieVector2[] = ring.map(({ x, y }) => {
        const point: IAutoMovieVector2 = { x: x + u, y: y + v };
        // A translated coordinate can exceed the binary64 range.
        if (Math.abs(point.x) === Infinity || Math.abs(point.y) === Infinity)
          throw new RangeError("A hollow coordinate overflowed.");
        return point;
      });
      loops.push({ rows: ends.map((at) => ({ at, ring: copy })) });
    }
  }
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
