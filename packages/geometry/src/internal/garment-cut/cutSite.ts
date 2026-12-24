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
  const mirror: boolean = mirrored(at.piece);
  const points: IAutoMovieVector2[] = at.type === "run"
    ? stretch(at, chart!.panel, mirror)
    : cutLine(`Site ${id}`, at.points, chart!, mirror, values, near);
  // A mirror turns the cloth to the line's right, so its direction turns too.
  if (at.type === "line" && mirror) points.reverse();
  if (cutLength(points) === 0) throw new RangeError(`Site ${id} has no extent`);
  if (type === "surface" && measurePlanarArea(points) <= 0)
    throw new RangeError(`The outline of site ${id} must run counterclockwise around some cloth`);
  return { ...common, place: { type: "line", panel: at.piece, points } };

  function stretch(
    { run, from = 0, to = 1 }: IAutoMovieGarmentSite.IRun, panel: IAutoMovieGarmentPanel, reverse: boolean,
  ): IAutoMovieVector2[] {
    const edge = cutEdges(panel).find((row) => row.id === run);
    if (!edge)
      throw new RangeError(`Site ${id} names the unknown run ${panel.id}.${run}`);
    if (from < 0 || from >= to || to > 1)
      throw new RangeError(`Site ${id} needs an increasing stretch of its run`);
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
