import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalDisturbanceFollow } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceFollow";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { bracketedBisection } from "../numeric-search/bracketedSearch/bracketedBisection";
import { toPhysicalSupportSpanContactsLocal } from "../physical-support/toPhysicalSupportSpanContactsLocal";
import { preparePlanarPolygonInside } from "../planar-polygon/preparePlanarPolygonInside";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";

export function preparePhysicalDisturbanceFollowCrossing(
  support: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
  omega: number,
  within = preparePlanarPolygonInside(support),
): (
  value: (t: number) => AutoMovieCorePhysicalIcpPlannerTools.IState,
) => (
  held: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
  d: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
  split: readonly AutoMovieCorePhysicalDisturbanceFollow.ICrossingSplitItem[],
  start: number,
  end: number,
) => number {
  return (
    value: (t: number) => AutoMovieCorePhysicalIcpPlannerTools.IState,
  ): ((
    held: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
    d: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
    split: readonly AutoMovieCorePhysicalDisturbanceFollow.ICrossingSplitItem[],
    start: number,
    end: number,
  ) => number) =>
  (
    held: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
    d: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
    split: readonly AutoMovieCorePhysicalDisturbanceFollow.ICrossingSplitItem[],
    start: number,
    end: number,
  ): number => {
  if (end === Infinity) return end;
  const gain: number = 1 + (split[0]?.gain ?? 0);
  function inside(t: number): boolean {
    const desired: AutoMovieCorePhysicalIcpPlannerTools.IState = value(t);
    const xi: AutoMovieCorePhysicalIcpPlannerTools.IFloor = addPhysicalDisturbanceForm(
      held,
      d,
      Math.exp(omega * (t - start)),
    );
    const pivot: AutoMovieCorePhysicalIcpPlannerTools.IFloor = addPhysicalDisturbanceForm(
      addPhysicalDisturbanceForm(desired.position, desired.velocity, -1 / omega),
      addPhysicalDisturbanceForm(xi, desired.position, -1),
      gain,
    );
    return within(toPhysicalSupportSpanContactsLocal(pivot));
  }
  const grid: number = 64;
  let before: number = start;
  for (let i: number = 1; i <= grid; ++i) {
    const t: number = start + ((end - start) * i) / grid;
    if (inside(t))
      // A grid step that rounds away leaves no width to scale.
      return bracketedBisection(
        (at: number): boolean => !inside(at),
        before,
        t,
        Math.max(Number.MIN_VALUE, (t - before) * powBinary64(2, -47.5)),
      );
    before = t;
  }
  return end;
  };
}
