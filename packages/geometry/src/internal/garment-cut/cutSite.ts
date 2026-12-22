import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentSite,
  IAutoMovieVector2,
} from "@automovie/interface";

import { FILM_SITE } from "../film-tolerance/FILM_SITE";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { pointInPlanarRing } from "../planar-intersection/pointInPlanarRing";
import type { ICutChart } from "./ICutChart";
import { cutCoordinates } from "./cutCoordinates";
import { cutLength } from "./cutLength";
import { cutStation } from "./cutStation";

/** Draw a site's line on its final panel, with its cloth to the left as in a stitch loop. */
export function cutSite(
  site: IAutoMovieGarmentSite,
  mirrored: (piece: string) => boolean,
  charts: ReadonlyMap<string, ICutChart>,
  openings: ReadonlySet<string>,
  values: ReadonlyMap<string, number>,
): IAutoMovieGarmentCut.ISite {
  const { id, type, at } = site;
  const depth: number | null = site.type === "socket" ? site.depth : null;
  if (depth !== null && depth <= 0) throw new RangeError(`Site ${id} needs a positive depth`);
  const common = { id, type, depth, side: site.side ?? "outer" } as const;
  if (at.type === "opening") {
    if (!openings.has(at.opening)) throw new RangeError(`Site ${id} names the unknown opening ${at.opening}`);
    return { ...common, place: at };
  }
  const chart: ICutChart | undefined = charts.get(at.piece);
  if (!chart) throw new RangeError(`Site ${id} names the unknown piece ${at.piece}`);
  const mirror: boolean = mirrored(at.piece);
  const points: IAutoMovieVector2[] = at.type === "run"
    ? stretch(at, chart.panel, mirror) : line(at, chart, mirror);
  if (cutLength(points) === 0) throw new RangeError(`Site ${id} has no extent`);
  if (type === "surface" && measurePlanarArea(points) <= 0)
    throw new RangeError(`The outline of site ${id} must run counterclockwise around some cloth`);
  return { ...common, place: { type: "line", panel: at.piece, points } };

  function stretch(
    { run, from = 0, to = 1 }: IAutoMovieGarmentSite.IRun, panel: IAutoMovieGarmentPanel, reverse: boolean,
  ): IAutoMovieVector2[] {
    const edge = panel.edges.find((row) => row.id === run);
    if (!edge) throw new RangeError(`Site ${id} names the unknown run ${panel.id}.${run}`);
    if (from < 0 || from >= to || to > 1) throw new RangeError(`Site ${id} needs an increasing stretch of its run`);
    const length: number = cutLength(edge.points);
    const start: number = length * (reverse ? 1 - to : from);
    const end: number = length * (reverse ? 1 - from : to);
    const inner: IAutoMovieVector2[] = [];
    let passed: number = 0;
    for (let i: number = 1; i < edge.points.length - 1; ++i) {
      passed += cutLength([edge.points[i - 1]!, edge.points[i]!]);
      if (passed > start && passed < end) inner.push(edge.points[i]!);
    }
    return [cutStation(edge.points, start), ...inner, cutStation(edge.points, end)];
  }

  function line(
    { points }: IAutoMovieGarmentSite.ILine, { panel, landmarks }: ICutChart, reverse: boolean,
  ): IAutoMovieVector2[] {
    const drawn: IAutoMovieVector2[] = points.map(cutCoordinates(values, landmarks).point);
    const placed: IAutoMovieVector2[] = reverse ? drawn.reverse().map(({ x, y }) => ({ x: -x, y })) : drawn;
    const ring: IAutoMovieVector2[] = panel.edges.flatMap((edge) => edge.points.slice(1));
    // A point on a curved run lies off the run's sampled chords.
    for (const point of placed)
      if (!pointInPlanarRing(point, ring) && offset(point, ring) > FILM_SITE)
        throw new RangeError(`Site ${id} has a point outside piece ${panel.id}`);
    return placed;
  }
}

/** Distance from a point to a closed ring. */
function offset(point: IAutoMovieVector2, ring: readonly IAutoMovieVector2[]): number {
  let nearest: number = Infinity;
  for (const [i, b] of ring.entries()) {
    const a: IAutoMovieVector2 = ring[(i + ring.length - 1) % ring.length]!;
    const x: number = b.x - a.x;
    const y: number = b.y - a.y;
    const square: number = x * x + y * y;
    const t: number = square === 0 ? 0
      : Math.max(0, Math.min(1, ((point.x - a.x) * x + (point.y - a.y) * y) / square));
    nearest = Math.min(nearest, Math.hypot(point.x - a.x - x * t, point.y - a.y - y * t));
  }
  return nearest;
}
