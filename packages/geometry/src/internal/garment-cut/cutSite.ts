import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentSite,
  IAutoMovieVector2,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import type { ICutChart } from "./ICutChart";
import { cutCoordinates } from "./cutCoordinates";
import { cutEdges } from "./cutEdges";
import { cutLength } from "./cutLength";
import { cutLine } from "./cutLine";
import { prepareCutStation } from "./prepareCutStation";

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
    ? cutCoordinates(values, chart).read(site.depth)
    : null;
  if (depth !== null && depth <= 0)
    throw new RangeError(`Site ${id} needs a positive depth`);
  const common = { id, type, depth, side: site.side ?? "outer" } as const;
  if (at.type === "opening") {
    if (!openings.has(at.opening))
      throw new RangeError(`Site ${id} names the unknown opening ${at.opening}`);
    return { ...common, place: at };
  }
  const place: IAutoMovieGarmentCut.ISiteStop["place"] = drawOf(
    `Site ${id}`,
    at,
    type === "surface",
  );
  if (site.type !== "ledge" || !site.stops?.length) return { ...common, place };
  const stops: IAutoMovieGarmentCut.ISiteStop[] = [];
  for (const [index, stop] of site.stops.entries()) {
    try {
      stops.push({
        closure: stop.closure,
        place: drawOf(`Site ${id} stop ${stop.closure}`, stop.at, false),
      });
    } catch (error) {
      if (!(error instanceof RangeError) || !onStop) throw error;
      onStop(index, error);
    }
  }
  return { ...common, place, ...(stops.length > 0 && { stops }) };

  function drawOf(
    label: string,
    target: IAutoMovieGarmentSite.IStop["at"],
    surface: boolean,
  ): IAutoMovieGarmentCut.ISiteStop["place"] {
    const own: ICutChart | undefined = charts.get(target.piece);
    if (!own)
      throw new RangeError(`${label} names the unknown piece ${target.piece}`);
    const mirror: boolean = mirrored(target.piece);
    const points: IAutoMovieVector2[] = target.type === "run"
      ? stretch(label, target, own.panel, mirror)
      : cutLine(
          label,
          target.type === "mark" ? [target.point, target.toward] : target.points,
          own,
          mirror,
          values,
          near,
        );
    const [point]: IAutoMovieVector2[] = points;
    // A mirror turns the cloth to the line's right, so its direction turns too.
    if (target.type !== "run" && mirror) points.reverse();
    if (target.type === "mark") {
      const [x, y]: [number, number] = [
        points[1]!.x - points[0]!.x,
        points[1]!.y - points[0]!.y,
      ];
      const long: number = hypotBinary64(x, y);
      return {
        type: "mark",
        panel: target.piece,
        point: point!,
        along: { x: x / long, y: y / long },
      };
    }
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
    const along: (distance: number) => IAutoMovieVector2 = prepareCutStation(edge.points);
    return [along(start), ...inner, along(end)];
  }
}
