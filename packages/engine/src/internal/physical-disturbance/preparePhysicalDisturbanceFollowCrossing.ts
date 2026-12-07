import type { AutoMovieEnginePhysicalDisturbanceFollow } from "../../physics/AutoMovieEnginePhysicalDisturbanceFollow";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { preparePlanarPolygonInside } from "../planar-polygon/preparePlanarPolygonInside";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";
import { toPhysicalSupportSpanContactsLocal } from "../physical-support/toPhysicalSupportSpanContactsLocal";

export function preparePhysicalDisturbanceFollowCrossing(
  support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  omega: number,
  within = preparePlanarPolygonInside(support),
): (
  value: (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IState,
) => (
  held: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
  d: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
  split: readonly AutoMovieEnginePhysicalDisturbanceFollow.ICrossingSplitItem[],
  start: number,
  end: number,
) => number {
  return (
    value: (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IState,
  ): ((
    held: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    d: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    split: readonly AutoMovieEnginePhysicalDisturbanceFollow.ICrossingSplitItem[],
    start: number,
    end: number,
  ) => number) =>
  (
    held: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    d: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    split: readonly AutoMovieEnginePhysicalDisturbanceFollow.ICrossingSplitItem[],
    start: number,
    end: number,
  ): number => {
  if (end === Infinity) return end;
  const gain: number = 1 + (split[0]?.gain ?? 0);
  function inside(t: number): boolean {
    const desired: AutoMovieEnginePhysicalIcpPlannerTools.IState = value(t);
    const xi: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = addPhysicalDisturbanceForm(
      held,
      d,
      Math.exp(omega * (t - start)),
    );
    const pivot: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = addPhysicalDisturbanceForm(
      addPhysicalDisturbanceForm(
        desired.position,
        desired.velocity,
        -1 / omega,
      ),
      addPhysicalDisturbanceForm(xi, desired.position, -1),
      gain,
    );
    return within(toPhysicalSupportSpanContactsLocal(pivot));
  }
  const grid: number = 64;
  let before: number = start;
  for (let i: number = 1; i <= grid; ++i) {
    const t: number = start + ((end - start) * i) / grid;
    if (inside(t)) {
      let low: number = before;
      let high: number = t;
      for (let j: number = 0; j < 48; ++j) {
        const middle: number = (low + high) / 2;
        if (inside(middle)) high = middle;
        else low = middle;
      }
      return high;
    }
    before = t;
  }
  return end;
  };
}
