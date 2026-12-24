import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieVector2,
} from "@automovie/interface";

import { pointInPlanarRing } from "../planar-intersection/pointInPlanarRing";
import type { ICutChart } from "./ICutChart";
import { cutCoordinates } from "./cutCoordinates";
import { cutLength } from "./cutLength";
import { cutTouch } from "./cutTouch";

/** Place an authored line on its final panel, in its authored order. */
export function cutLine(
  owner: string,
  points: readonly IAutoMovieGarmentDeclaration.Point[],
  { panel, landmarks }: ICutChart,
  mirror: boolean,
  values: ReadonlyMap<string, number>,
  near: number,
): IAutoMovieVector2[] {
  const drawn: IAutoMovieVector2[] = points.map(
    cutCoordinates(values, landmarks).point,
  );
  const placed: IAutoMovieVector2[] = mirror
    ? drawn.map(({ x, y }) => ({ x: -x, y }))
    : drawn;
  const ring: IAutoMovieVector2[] = panel.edges.flatMap((edge) =>
    edge.points.slice(1),
  );
  for (const point of placed)
    if (!pointInPlanarRing(point, ring) && !cutTouch(panel, point, near))
      throw new RangeError(`${owner} has a point outside piece ${panel.id}`);
  if (cutLength(placed) === 0) throw new RangeError(`${owner} has no extent`);
  return placed;
}
