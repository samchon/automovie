import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentSite,
  IAutoMovieVector2,
} from "@automovie/interface";

import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import type { ICutChart } from "./ICutChart";
import { cutCoordinates } from "./cutCoordinates";
import { cutEdges } from "./cutEdges";
import { cutLength } from "./cutLength";
import { cutLine } from "./cutLine";
import { cutStation } from "./cutStation";

/** Draw a site's line on its final panel, with its cloth to the left as in a stitch loop. */
export function cutSite(
  site: IAutoMovieGarmentSite,
  mirrored: (piece: string) => boolean,
  charts: ReadonlyMap<string, ICutChart>,
  openings: ReadonlySet<string>,
  values: ReadonlyMap<string, number>,
  near: number,
  onStop?: (index: number, error: RangeError) => void,
): IAutoMovieGarmentCut.ISite {
  const { id, type, at } = site;
  const chart: ICutChart | undefined = at.type === "opening"
    ? undefined
    : charts.get(at.piece);
  if (at.type !== "opening" && !chart)
    throw new RangeError(`Site ${id} names the unknown piece ${at.piece}`);
  const depth: number | null = site.type === "socket"
    ? cutCoordinates(values, chart?.landmarks ?? new Map()).read(site.depth)
    : null;
  if (depth !== null && depth <= 0)
    throw new RangeError(`Site ${id} needs a positive depth`);
  const common = { id, type, depth, side: site.side ?? "outer" } as const;
  if (at.type === "opening") {
    if (!openings.has(at.opening))
      throw new RangeError(`Site ${id} names the unknown opening ${at.opening}`);
    return { ...common, place: at };
  }
  const place: IAutoMovieGarmentCut.ILine = lineOf(`Site ${id}`, at, type === "surface");
  if (site.type !== "ledge" || !site.stops?.length) return { ...common, place };
  const stops: IAutoMovieGarmentCut.ISiteStop[] = [];
  for (const [index, stop] of site.stops.entries()) {
    try {
      stops.push({
        closure: stop.closure,
        place: lineOf(`Site ${id} stop ${stop.closure}`, stop.at, false),
      });
    } catch (error) {
      if (!(error instanceof RangeError) || !onStop) throw error;
      onStop(index, error);
    }
  }
  return { ...common, place, ...(stops.length > 0 && { stops }) };

  function lineOf(
    label: string,
    target: IAutoMovieGarmentSite.IRun | IAutoMovieGarmentSite.ILine,
    surface: boolean,
  ): IAutoMovieGarmentCut.ILine {
    const own: ICutChart | undefined = charts.get(target.piece);
    if (!own)
      throw new RangeError(`${label} names the unknown piece ${target.piece}`);
    const mirror: boolean = mirrored(target.piece);
    const points: IAutoMovieVector2[] = target.type === "run"
      ? stretch(label, target, own.panel, mirror)
      : cutLine(label, target.points, own, mirror, values, near);
    // A mirror turns the cloth to the line's right, so its direction turns too.
    if (target.type === "line" && mirror) points.reverse();
    if (cutLength(points) === 0) throw new RangeError(`${label} has no extent`);
    if (surface && measurePlanarArea(points) <= 0)
      throw new RangeError(`The outline of ${label.toLowerCase()} must run counterclockwise around some cloth`);
    return { type: "line", panel: target.piece, points };
  }

  function stretch(
    label: string,
    { run, from = 0, to = 1 }: IAutoMovieGarmentSite.IRun, panel: IAutoMovieGarmentPanel, reverse: boolean,
  ): IAutoMovieVector2[] {
    const edge = cutEdges(panel).find((row) => row.id === run);
    if (!edge)
      throw new RangeError(`${label} names the unknown run ${panel.id}.${run}`);
    if (from < 0 || from >= to || to > 1)
      throw new RangeError(`${label} needs an increasing stretch of its run`);
    const length: number = cutLength(edge.points);
    const start: number = length * (reverse ? 1 - to : from);
    const end: number = length * (reverse ? 1 - from : to);
    const inner: IAutoMovieVector2[] = [];
    let passed: number = 0;
    for (let i: number = 1; i < edge.points.length - 1; ++i) {
      passed += cutLength([edge.points[i - 1]!, edge.points[i]!]);
      if (passed > start && passed < end) inner.push(edge.points[i]!);
    }
    return [
      cutStation(edge.points, start),
      ...inner,
      cutStation(edge.points, end),
    ];
  }
}
