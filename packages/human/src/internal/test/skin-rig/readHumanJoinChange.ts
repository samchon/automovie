import { type AutoMovieGeometryLoftAssembly, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

type Skin = Pick<AutoMovieGeometryLoftAssembly.IMesh, "positions" | "normals">;
type Net = Pick<AutoMovieGeometryLoftAssembly.INet, "owners" | "parts" | "near" | "starts">;
type Hit = Pick<AutoMovieGeometryLoftAssembly.IAddedJoin, "vertex" | "other" | "unchanged" | "originalReach" | "distance" | "original" | "reach">;

interface IPlace {
  readonly point: AutoMovieVector3Tuple;
  readonly normal: AutoMovieVector3Tuple;
}

interface IChange {
  readonly pair: readonly [string, string];
  readonly near: boolean;
  readonly cut: IPlace;
  readonly carried: IPlace;
  readonly travel: number;
  readonly originalDistanceBounds: readonly [number, number] | null;
  readonly margins: {
    readonly before: number;
    readonly after: number;
    readonly movedOnly: number;
    readonly reachOnly: number;
  } | null;
}

/**
 * Follow the first vertex that raised a join candidate, in millimetres left, up and forward.
 *
 * On an unchanged skin the distance to the other part's triangles changes by
 * at most the vertex's travel. Outside the saved neighbourhood the original
 * search also gives a lower bound. Keep both bounds even if they disagree.
 */
export function readHumanJoinChange(
  net: Net, source: Skin, target: Skin, { vertex, other, unchanged, originalReach, distance, original, reach }: Hit,
): IChange {
  const owner: number = net.owners[vertex]!;
  const near: boolean = net.near.subarray(net.starts[vertex]!, net.starts[vertex + 1]!).includes(other);
  const offset: number = 3 * vertex;
  const read = (values: Float64Array): AutoMovieVector3Tuple => [values[offset]!, values[offset + 1]!, values[offset + 2]!];
  const place = (skin: Skin): IPlace => ({ point: read(skin.positions), normal: read(skin.normals) });
  const cut: IPlace = place(source);
  const carried: IPlace = place(target);
  const travel: number = AutoMovieGeometrySolidVector.distance(cut.point, carried.point);
  const lower: number = near ? 0 : originalReach ?? 0;
  return {
    pair: [net.parts[Math.min(owner, other)]!, net.parts[Math.max(owner, other)]!],
    near, cut, carried, travel,
    originalDistanceBounds: unchanged ? [Math.max(lower, distance - travel), distance + travel] : null,
    // Negative means the search reaches the other part. Exchange one
    // measurement at a time only when the other solid stayed in place.
    margins: unchanged && original ? {
      before: original.distance - original.reach, after: distance - reach,
      movedOnly: distance - original.reach, reachOnly: original.distance - reach,
    } : null,
  };
}
