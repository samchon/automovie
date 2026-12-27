import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieVector2,
} from "@automovie/interface";

import { placeInRing } from "../planar-outline/placeInRing";
import type { ICutChart } from "./ICutChart";
import { cutCoordinates } from "./cutCoordinates";
import { cutLength } from "./cutLength";
import { cutTouch } from "./cutTouch";

/** Place an authored line on its final panel, in its authored order. */
export function cutLine(
  owner: string,
  points: readonly IAutoMovieGarmentDeclaration.Point[],
  chart: ICutChart,
  mirror: boolean,
  values: ReadonlyMap<string, number>,
  near: number,
): IAutoMovieVector2[] {
  const { panel }: ICutChart = chart;
  const drawn: IAutoMovieVector2[] = points.map(
    cutCoordinates(values, chart).point,
  );
  const placed: IAutoMovieVector2[] = mirror
    ? drawn.map(({ x, y }) => ({ x: -x, y }))
    : drawn;
  const ring: IAutoMovieVector2[] = panel.edges.flatMap((edge) =>
    edge.points.slice(1),
  );
  for (const point of placed)
    if (placeInRing(point, ring) < 0 && !cutTouch(panel, point, near))
      throw new RangeError(`${owner} has a point outside piece ${panel.id}`);
  if (cutLength(placed) === 0) throw new RangeError(`${owner} has no extent`);
  return placed;
}
