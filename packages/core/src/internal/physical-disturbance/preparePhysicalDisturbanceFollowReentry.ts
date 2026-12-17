import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalDisturbanceFollow } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceFollow";
import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceForm";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { toPhysicalSupportSpanContactsLocal } from "../physical-support/toPhysicalSupportSpanContactsLocal";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import type { IPhysicalDisturbanceFollowReentryEdge } from "./IPhysicalDisturbanceFollowReentryEdge";
import type { IPhysicalDisturbanceFollowReentryUnit } from "./IPhysicalDisturbanceFollowReentryUnit";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";
import { scaledPhysicalDisturbanceForm } from "./scaledPhysicalDisturbanceForm";

export function preparePhysicalDisturbanceFollowReentry(
  support: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
  omega: number,
): (
  form: AutoMovieCorePhysicalDisturbanceForm.IFormExp,
  held: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
  d: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
  split: readonly AutoMovieCorePhysicalDisturbanceFollow.IReentrySplitItem[],
) => number {
  const centre: AutoMovieCorePhysicalPlanarPolygon.IPoint = planarPolygonCentroid(
    [...support],
  );
  const edges: IPhysicalDisturbanceFollowReentryEdge[] = support.map(
    (
      a: AutoMovieCorePhysicalPlanarPolygon.IPoint,
      i: number,
    ): IPhysicalDisturbanceFollowReentryEdge => {
      const b: AutoMovieCorePhysicalPlanarPolygon.IPoint = support[(i + 1) % support.length]!;
      const x: number = b.x - a.x;
      const y: number = b.y - a.y;
      return {
        a,
        x,
        y,
        sign: x * (centre.y - a.y) - y * (centre.x - a.x) >= 0 ? 1 : -1,
      };
    },
  );
  return (
    form: AutoMovieCorePhysicalDisturbanceForm.IFormExp,
    held: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
    d: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
    split: readonly AutoMovieCorePhysicalDisturbanceFollow.IReentrySplitItem[],
  ): number => {
  // The gain operator of the split: K v = sum (1 + k_i) (v . u_i) u_i over
  // its unit directions, or (1 + k) v for a single gain.
    const units: IPhysicalDisturbanceFollowReentryUnit[] = split
    .filter((term) => Math.hypot(term.b.x, term.b.z) > 0)
    .map((term) => ({
      u: scaledPhysicalDisturbanceForm(term.b, 1 / Math.hypot(term.b.x, term.b.z)),
      k: 1 + term.gain,
    }));
    function gain(
      v: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
    ): AutoMovieCorePhysicalIcpPlannerTools.IFloor {
      return split.length === 1 || units.length < 2
      ? scaledPhysicalDisturbanceForm(
          v,
          1 + (split[0]?.gain ?? 0),
        )
      : units.reduce(
          (
            sum: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
            unit,
          ): AutoMovieCorePhysicalIcpPlannerTools.IFloor =>
            addPhysicalDisturbanceForm(
              sum,
              unit.u,
              unit.k * (v.x * unit.u.x + v.z * unit.u.z),
            ),
          { x: 0, z: 0 },
        );
    }
    const base: AutoMovieCorePhysicalIcpPlannerTools.IFloor = addPhysicalDisturbanceForm(
      form.q,
      gain(addPhysicalDisturbanceForm(held, form.q, -1)),
    );
    const slope: AutoMovieCorePhysicalIcpPlannerTools.IFloor = gain(
      addPhysicalDisturbanceForm(d, form.r, -1),
    );
    const b0: AutoMovieCorePhysicalPlanarPolygon.IPoint = toPhysicalSupportSpanContactsLocal(
      base,
    );
    const b1: AutoMovieCorePhysicalPlanarPolygon.IPoint = toPhysicalSupportSpanContactsLocal(
      addPhysicalDisturbanceForm(base, slope),
    );
    const direction: AutoMovieCorePhysicalPlanarPolygon.IPoint = {
      x: b1.x - b0.x,
      y: b1.y - b0.y,
    };
    let lower: number = 1;
    let upper: number = Number.POSITIVE_INFINITY;
    for (const { a, x, y, sign } of edges) {
      const alpha: number = sign * (x * (b0.y - a.y) - y * (b0.x - a.x));
      const beta: number = sign * (x * direction.y - y * direction.x);
      if (beta > 0) lower = Math.max(lower, -alpha / beta);
      else if (beta < 0) upper = Math.min(upper, -alpha / beta);
    else if (alpha < 0) upper = Number.NEGATIVE_INFINITY;
    }
    if (lower > upper) return Number.POSITIVE_INFINITY;
    return form.start + Math.log(lower) / omega;
  };
}
