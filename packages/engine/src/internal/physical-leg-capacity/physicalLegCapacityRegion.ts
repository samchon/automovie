import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEnginePhysicalLegCapacity } from "../../physics/AutoMovieEnginePhysicalLegCapacity";
import { prepareConvexHull2D } from "../convex-hull/hullQueries";
import { physicalLegCapacityIntersect } from "./physicalLegCapacityIntersect";

export function physicalLegCapacityRegion(
  feet: readonly AutoMovieEnginePhysicalLegCapacity.IRegionFeetItem[],
): IAutoMovieVector3[] | undefined {
  if (feet.length < 2) return undefined;
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    prepareConvexHull2D();
  let out: IAutoMovieVector3[] = hullOf(
    feet.flatMap((foot) => [...foot.points]),
  );
  let bounded: boolean = false;
  feet.forEach((foot, i: number): void => {
    if (foot.share >= 1) return;
    const others: IAutoMovieVector3[] = hullOf(
      feet.flatMap((other, j: number) => (j === i ? [] : [...other.points])),
    );
    const share: number = Math.max(0, foot.share);
    const drawn: IAutoMovieVector3[] = others.flatMap(
      (r: IAutoMovieVector3) =>
        foot.points.map(
          (q: IAutoMovieVector3): IAutoMovieVector3 => ({
            x: (1 - share) * r.x + share * q.x,
            y: r.y,
            z: (1 - share) * r.z + share * q.z,
          }),
        ),
    );
    out = physicalLegCapacityIntersect(out, hullOf([...others, ...drawn]));
    bounded = true;
  });
  return bounded && out.length >= 3 ? out : undefined;
}
