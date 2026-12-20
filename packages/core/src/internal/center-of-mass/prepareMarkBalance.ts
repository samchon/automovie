import {
  AutoMovieGeometryArticulationOperations as Articulation,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieMark,
  IAutoMovieMarkBalance,
  IAutoMovieVector3,
} from "@automovie/interface";

const prepareConvexHull2D = AutoMovieGeometryMath.prepareConvexHull2D;

export function prepareMarkBalance(
  path: IAutoMovieMarkBalance.IProps["path"],
): (
  centre: IAutoMovieMarkBalance.IProps["centre"],
  support: IAutoMovieMarkBalance.IProps["support"],
) => IAutoMovieMark[] {
  const comPath: string = `${path}/com`;
  const supportPath: string = `${path}/support`;
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    prepareConvexHull2D();
  return (
    centre: IAutoMovieMarkBalance.IProps["centre"],
    support: IAutoMovieMarkBalance.IProps["support"],
  ): IAutoMovieMark[] => {
    if (support.length === 0)
      throw new Error("markAutoMovieBalance: there is no support point");
    const hull: IAutoMovieVector3[] = hullOf(support);
    const margin: number = Articulation.prepareHullMargin(hull)(centre);
    const points: number[] = hull.flatMap(
      (point: IAutoMovieVector3): number[] => [point.x, point.y, point.z],
    );
    return [
      {
        path: comPath,
        kind: "com",
        label: "centre of mass",
        color: 0x6b8e23,
        shape: {
          type: "points",
          points: [centre.x, centre.y, centre.z],
        },
        flagged: margin < 0,
        anchor: null,
      },
      {
        path: supportPath,
        kind: "support",
        label: "base of support",
        color: 0xa0522d,
        shape:
          hull.length === 1
            ? { type: "points", points }
            : hull.length === 2
              ? { type: "segments", points }
              : { type: "polyline", points, closed: true },
        flagged: false,
        anchor: null,
      },
    ];
  };
}
