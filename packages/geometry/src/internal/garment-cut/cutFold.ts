import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentEdge,
  IAutoMovieGarmentFold,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { ICutChart } from "./ICutChart";
import { cutCoordinates } from "./cutCoordinates";
import { cutLine } from "./cutLine";

/**
 * Draw a fold on its final panel. A mirrored piece keeps its outer side, so the
 * angle keeps its sign.
 */
export function cutFold(
  { id, piece, points, degrees }: IAutoMovieGarmentFold,
  mirrored: (piece: string) => boolean,
  charts: ReadonlyMap<string, ICutChart>,
  values: ReadonlyMap<string, number>,
  near: number,
): IAutoMovieGarmentCut.IFold {
  const chart: ICutChart | undefined = charts.get(piece);
  if (!chart)
    throw new RangeError(`Fold ${id} names the unknown piece ${piece}`);
  const angle: number = cutCoordinates(values, chart.landmarks).read(degrees);
  if (angle === 0 || Math.abs(angle) > 180)
    throw new RangeError(`Fold ${id} needs an angle from -180 to 180 degrees other than zero`);
  return "runs" in points
    ? {
        id,
        panel: piece,
        points: follow(points.runs),
        runs: points.runs,
        degrees: angle,
      }
    : {
        id,
        panel: piece,
        points: cutLine(
          `Fold ${id}`,
          points,
          chart,
          mirrored(piece),
          values,
          near,
        ),
        degrees: angle,
      };

  /** The outline of the panel or the rim of its opening along some runs, whichever way they are named. */
  function follow(runs: readonly string[]): IAutoMovieVector2[] {
    const { edges: outline, openings = [] } = chart!.panel;
    const edges: readonly IAutoMovieGarmentEdge[] = openings.map(({ lips }) => lips).find((
      lips,
    ) => lips.some((lip) => runs.includes(lip.id))) ?? outline;
    const first: number = Math.min(
      ...runs.map((run) => edges.findIndex((edge) => edge.id === run)),
    );
    if (first < 0)
      throw new RangeError(`Fold ${id} follows a run that piece ${piece} has not`);
    const names: readonly string[] = edges[first]!.id === runs[0]
      ? runs
      : [...runs].reverse();
    const points: IAutoMovieVector2[] = [edges[first]!.points[0]!];
    for (const [i, name] of names.entries()) {
      if (edges[first +
        i]?.id !== name)
        throw new RangeError(`Fold ${id} follows runs of piece ${piece} that do not meet`);
      points.push(...edges[first + i]!.points.slice(1));
    }
    return points;
  }
}
