import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { massCentre } from "../human-support/massCentre";
import { nearestSupport } from "../human-support/nearestSupport";
import { type IRig, rigSite } from "../performance/retainedRigs";
import type { IFloorBearing } from "./IFloorBearing";
import type { IFloorPosture } from "./IFloorPosture";
import type { IFloorSpan } from "./IFloorSpan";
import type { IFloorStage } from "./IFloorStage";
import { bearsWeight } from "./bearsWeight";
import { leadingBearings } from "./leadingBearings";
import { prepareFloorHang } from "./prepareFloorHang";

/**
 * Place the root at every stage.
 *
 * Known places spread from the entry forwards and from later stated stages
 * backwards, over the parts that bear through. They meet where the body turns
 * over its own surface, else right after the entry.
 *
 * @param props.postures The posture of each stage.
 * @param props.hangs The root that hangs on what bears through each span.
 * @returns `bearing` puts the bearing parts at their places. `balanced` also has
 *   the mass over the hands and feet where only those bear.
 */
export function placeStages(props: {
  rig: IRig;
  stages: readonly IFloorStage[];
  postures: readonly IFloorPosture[];
  spans: readonly IFloorSpan[];
  hangs: readonly ((posture: IFloorPosture) => IAutoMovieVector3)[];
  floor: number;
}): { bearing: readonly IAutoMovieVector3[]; balanced: readonly IAutoMovieVector3[] } {
  const { rig, stages, postures, spans, hangs, floor } = props;
  function reach(i: number, { site }: IFloorBearing): IAutoMovieVector3 {
    return Q.rotateVector(postures[i]!.rotation, rigSite(rig, postures[i]!.bones, site)!.position);
  }
  const places: (IAutoMovieVector3 | undefined)[] = stages.map(({ root, bearings }: IFloorStage, i: number) => {
    if (root) return root;
    const stated: readonly IFloorBearing[] = leadingBearings(bearings.filter(({ at }: IFloorBearing): boolean => at !== undefined));
    if (!stated.length) return undefined;
    const sum: IAutoMovieVector3 = stated.reduce((total: IAutoMovieVector3, item: IFloorBearing): IAutoMovieVector3 =>
      V.add(total, V.subtract(item.at!, reach(i, item))), { x: 0, y: 0, z: 0 });
    return V.scale(sum, 1 / stated.length);
  });
  /** The way of the root over span `k`, from its first stage to its second. */
  function way(k: number): IAutoMovieVector3 {
    const posed: IAutoMovieVector3 = V.subtract(hangs[k]!(postures[k + 1]!), hangs[k]!(postures[k]!));
    const { travel }: IFloorStage = stages[k + 1]!;
    return travel ? V.add(posed, travel) : posed;
  }
  const free: number = Math.max(0, spans.findIndex(({ turning }: IFloorSpan): boolean => turning));
  for (let i: number = stages.length - 2; i > free; --i)
    if (!places[i] && places[i + 1]) places[i] = V.subtract(places[i + 1]!, way(i));
  for (let i: number = 1; i < stages.length; ++i) places[i] ??= V.add(places[i - 1]!, way(i - 1));

  const bearing: IAutoMovieVector3[] = places.map((place: IAutoMovieVector3 | undefined, i: number): IAutoMovieVector3 => {
    const { root, bearings }: IFloorStage = stages[i]!;
    if (root || !bearings.length) return place!;
    const own = prepareFloorHang({ rig, lead: leadingBearings(bearings), bearings, turning: false });
    return { ...place!, y: floor + own(postures[i]!).y };
  });
  const balanced: IAutoMovieVector3[] = bearing.map((place: IAutoMovieVector3, i: number): IAutoMovieVector3 => {
    const { root, bearings }: IFloorStage = stages[i]!;
    if (root || !bearings.length || bearings.some(({ part }: IFloorBearing): boolean => bearsWeight(part))) return place;
    const mass = massCentre(rig, postures[i]!.bones);
    if (!mass) return place;
    // A whole sole bears from the heel to the toe, any other site by itself.
    const names: readonly string[] = bearings.flatMap(({ site }: IFloorBearing): string[] => site.startsWith("sole")
      ? ["heel", "toe"].map((name: string): string => name + site.slice(4)) : [site]);
    const points: IAutoMovieVector3[] = [];
    for (const name of names) {
      const at = rigSite(rig, postures[i]!.bones, name);
      if (at) points.push(V.add(place, Q.rotateVector(postures[i]!.rotation, at.position)));
    }
    const centre: IAutoMovieVector3 = V.add(place, Q.rotateVector(postures[i]!.rotation, mass.centre));
    return V.add(place, V.horizontal(V.subtract(nearestSupport(points, centre), centre)));
  });
  return { bearing, balanced };
}
