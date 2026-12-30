import type { IAutoMovieModelDrawingFinish } from "@automovie/interface";

import type { ITurnedPoint } from "../form-geometry/ITurnedPoint";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { IFinishRuler } from "./IFinishRuler";
import type { IRoundWall } from "./IRoundWall";
import { roundRadiiAt } from "./roundRadiiAt";

/**
 * A meridian told in a round wall. Between two of its points it bends where the surfaces that
 * it runs along do, unless one of them states a flare of its own.
 *
 * @param middle Height of the middle of the cell above the origin of the part.
 */
export function followRoundWall(
  wall: IRoundWall,
  meridian: readonly IAutoMovieModelDrawingFinish.IMeridianPoint[],
  ruler: IFinishRuler,
  middle: number,
): readonly ITurnedPoint[] {
  const rows: readonly IRoundWall.IRow[] = [...wall.outer, ...wall.inner];
  const weld: number = weldDistance(
    Math.max(...rows.map(({ x, y, z }) => Math.max(x, Math.abs(y), z))),
  );
  const [foot, rim] = wall.ends;
  const places: readonly IPlace[] = meridian.map(
    ([radius, height, flare]): IPlace => {
      const [share, units] = typeof radius === "number" ? [radius, 0] : radius;
      return { share, units, height: middle + ruler.along(height, "y"), flare };
    },
  );
  const points: readonly ITurnedPoint[] = places.flatMap((
    place,
    k,
  ): ITurnedPoint[] => {
    const next: IPlace | undefined = places[k + 1];
    if (!next || place.flare !== undefined || next.flare !== undefined)
      return [pointAt(place)];
    const [low, high] = [Math.min(place.height, next.height) + weld, Math.max(place.height, next.height) - weld];
    const heights: number[] = [
      ...(place.share > 0 || next.share > 0 ? wall.outer : []),
      ...(place.share < 1 || next.share < 1 ? wall.inner : []),
    ].map(({ y }) => y).filter((y) => y > low && y < high)
      .sort((a, b) => next.height > place.height ? a - b : b - a);
    return [place, ...heights.map((height): IPlace => {
      const way: number = (height - place.height) / (next.height - place.height);
      return {
        height,
        share: place.share + (next.share - place.share) * way,
        units: place.units + (next.units - place.units) * way,
      };
    })].map(pointAt);
  });
  return tidied(points);

  function pointAt({ share, units, height, flare }: IPlace): ITurnedPoint {
    const read = (surface: readonly IRoundWall.IRow[]): IRoundWall.Radii => {
      if (flare === undefined) return roundRadiiAt(surface, height);
      const [from, to] = [
        roundRadiiAt(surface, foot),
        roundRadiiAt(surface, rim),
      ];
      return {
        x: from.x + (to.x - from.x) * flare,
        z: from.z + (to.z - from.z) * flare,
      };
    };
    const [inner, outer] = [read(wall.inner), read(wall.outer)];
    const x: number = inner.x +
      share * (outer.x -
      inner.x) +
      units * ruler.unit;
    const z: number = inner.z +
      share * (outer.z -
      inner.z) +
      units * ruler.unit;
    // Where the wall closes over the axis, nothing goes on beyond it.
    const open: boolean = x > weld && z > weld;
    return { x: open ? x : 0, y: height - middle, z: open ? z : 0 };
  }

  /** Without points that meet the last one and those between two others on the axis. */
  function tidied(line: readonly ITurnedPoint[]): readonly ITurnedPoint[] {
    const meet = (a: ITurnedPoint, b: ITurnedPoint): boolean =>
      Math.abs(a.x - b.x) <= weld &&
        Math.abs(a.y - b.y) <= weld &&
        Math.abs(a.z! - b.z!) <= weld;
    const ring: boolean = line.length > 2 && meet(line[0]!, line.at(-1)!);
    const apart: readonly ITurnedPoint[] = (ring ? line.slice(1) : line).filter(
      (point, k, all) => {
        const before: ITurnedPoint | undefined = all[k - 1] ?? (ring ? all.at(-1) : undefined);
        return !before || !meet(before, point);
      },
    );
    const kept: readonly ITurnedPoint[] = apart.filter(({ x }, k) => {
      const before: ITurnedPoint | undefined = apart[k - 1] ?? (ring ? apart.at(-1) : undefined);
      const after: ITurnedPoint | undefined = apart[k + 1] ?? (ring ? apart[0] : undefined);
      return Math.max(x, before?.x ?? 0, after?.x ?? 0) > 0;
    });
    return ring && kept.length ? [kept.at(-1)!, ...kept] : kept;
  }
}

/** A place in the wall before its radii are read. */
interface IPlace {
  readonly share: number;
  readonly units: number;
  /** Metres above the origin of the part. */
  readonly height: number;
  readonly flare?: number | undefined;
}
