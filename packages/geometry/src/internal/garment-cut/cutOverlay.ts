import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentOverlay,
  IAutoMovieGarmentSpan,
} from "@automovie/interface";

import type { ICutChart } from "./ICutChart";
import { cutLine } from "./cutLine";
import { cutPresent } from "./cutPresent";

/** Draw the line on the panel below that an overlay's present runs are sewn to. */
export function cutOverlay(
  { id, runs, onto, side = "outer" }: IAutoMovieGarmentOverlay,
  mirrored: (piece: string) => boolean,
  charts: ReadonlyMap<string, ICutChart>,
  values: ReadonlyMap<string, number>,
  near: number,
): IAutoMovieGarmentCut.IOverlay {
  const chart: ICutChart | undefined = charts.get(onto.piece);
  if (!chart)
    throw new RangeError(`Overlay ${id} names the unknown piece ${onto.piece}`);
  const sewn: IAutoMovieGarmentSpan[] = runs.filter((span) =>
    cutPresent(values, span.when),
  );
  if (sewn.some((span) => span.panel === onto.piece))
    throw new RangeError(`Overlay ${id} sews piece ${onto.piece} onto itself`);
  return {
    id,
    runs: sewn,
    panel: onto.piece,
    side,
    points: cutLine(
      `Overlay ${id}`,
      onto.points,
      chart,
      mirrored(onto.piece),
      values,
      near,
    ),
  };
}
