import type { ILevelPoint } from "./ILevelPoint";
import type { ILevelRegion } from "./ILevelRegion";
import type { ILevelSide } from "./ILevelSide";
import type { IRegionReserve } from "./IRegionReserve";
import { listRegionCorners } from "./listRegionCorners";
import { measureRegionReserve } from "./measureRegionReserve";

/**
 * Bring a place into all regions that hold at one second.
 *
 * A place that is `wished` may use a whole region. Any other one goes to where contacts are
 * pressed by habit. Where nobody states a habit it goes to the nearest place of the region halved
 * about its middle, so that the bodies do not stand at an edge. One that is `kept` stays where it is
 * inside, and an `inner` one does not. Regions that have no place in common give the mean of what
 * each asks for.
 *
 * @param near Rounding of a place, metres.
 * @param cyclic Whether the solver owns plain numeric sides that can be checked in any order.
 */
export function clampMassPlace(
  place: ILevelPoint,
  regions: readonly IKept[],
  rule: "wished" | "kept" | "inner",
  near: number,
  cyclic: boolean = false,
): ILevelPoint {
  if (!regions.length) return place;
  if (regions.length === 1) return clampOne(place, regions[0]!, rule, near);
  const habit: boolean = rule !== "wished" &&
    regions.some(({ habit }) => habit);
  const sides: readonly ILevelSide[] = regions.flatMap(
    (region) => (habit ? region.habit ?? region.whole : region.whole).sides,
  );
  // A common corner rules out the separate-clamp fallback. An accepted place
  // then needs no other corner unless the rule shrinks the whole footprint.
  const firstOnly: boolean = cyclic && (rule !== "inner" || habit) &&
    sides.every(({ x, z, most }) => most - x * place.x - z * place.z >= -near);
  const corners: readonly ILevelPoint[] = listRegionCorners(sides, near, cyclic, firstOnly);
  if (!corners.length) {
    const each: readonly ILevelPoint[] = regions.map((region) =>
      clampOne(place, region, rule, near),
    );
    return meanOf(each);
  }
  if (firstOnly) return place;
  return clampRegion(place, { sides, corners }, rule, habit, near);
}

function clampOne(
  place: ILevelPoint,
  region: IKept,
  rule: "wished" | "kept" | "inner",
  near: number,
): ILevelPoint {
  const own: ILevelRegion | null = rule === "wished" ? null : region.habit;
  return clampRegion(place, own ?? region.whole, rule, own !== null, near);
}

function clampRegion(
  place: ILevelPoint,
  region: ILevelRegion,
  rule: "wished" | "kept" | "inner",
  habit: boolean,
  near: number,
): ILevelPoint {
  if (rule === "wished" || habit) return nearest(place, region, near);
  if (rule === "kept" && measureRegionReserve(region, place, near).reserve >= 0)
    return place;
  const { sides, corners } = region;
  if (!corners.length) return nearest(place, region, near);
  const middle: ILevelPoint = meanOf(corners);
  return nearest(
    place,
    {
      sides: sides.map(({ x, z, most }) => ({
        x,
        z,
        most: (most + x * middle.x + z * middle.z) / 2,
      })),
      corners: corners.map((corner) => meanOf([corner, middle])),
    },
    near,
  );
}

/** What contacts bear, and the part of it where they are pressed by habit. */
interface IKept {
  readonly whole: ILevelRegion;
  readonly habit: ILevelRegion | null;
}

function nearest(
  place: ILevelPoint,
  region: ILevelRegion,
  near: number,
): ILevelPoint {
  const { reserve, x, z }: IRegionReserve = measureRegionReserve(
    region,
    place,
    near,
  );
  return reserve < 0
    ? { x: place.x + x * reserve, z: place.z + z * reserve }
    : place;
}

function meanOf(places: readonly ILevelPoint[]): ILevelPoint {
  const sum = (axis: "x" | "z"): number =>
    places.reduce((total, place) => total + place[axis], 0) / places.length;
  return { x: sum("x"), z: sum("z") };
}
