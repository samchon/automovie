import type { IAutoMovieModelConstraint, IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeInfusionStand } from "../../../../../templates/props/AutoMovieArchetypeInfusionStand";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/** Constrain the telescoping tubes and the radial reach of the base. */
export function infusionStandFits(
  stand: AutoMovieArchetypeInfusionStand.IStand,
  held: IAutoMovieModelDeclaration.IExpression<never>,
): readonly IAutoMovieModelConstraint<"height" | "diameter" | "width">[] {
  const travel = difference<never>(stand.highest, stand.lowest);
  const hangers = [{
    name: "hooks", value: stand.hooks, least: 1,
    reason: "A bag contact requires a hook.",
  }];
  const wireRadius = scaled<never>(0.5, stand.hook.wire);
  return [
    {
      requires: hangers,
      terms: {},
      maximum: difference<never>(stand.hook.reach, sum<never>(scaled<never>(0.5, stand.inner), wireRadius)),
      open: "maximum",
      reason: "The hanging point lies outside the inner tube.",
    },
    {
      requires: hangers,
      terms: {},
      maximum: difference<never>(stand.hook.drop, wireRadius),
      open: "maximum",
      reason: "The upright tip rises above the hanging point.",
    },
    {
      terms: {},
      maximum: held,
      open: "maximum",
      reason: "The lowered tube leaves a grip above the outer tube and below any hooks.",
    },
    {
      terms: {},
      maximum: difference<never>(stand.outer, travel),
      open: "maximum",
      reason: "At full extension the inner tube still overlaps the outer tube.",
    },
    {
      terms: {},
      maximum: travel,
      open: "maximum",
      reason: "The highest setting exceeds the lowest setting.",
    },
    {
      terms: { height: 1 },
      minimum: stand.lowest,
      maximum: stand.highest,
      reason: "The inner tube slides between its lowest and highest height.",
    },
    {
      terms: { diameter: 1 },
      minimum: stand.inner,
      open: "minimum",
      reason: "The inner tube runs in the outer one.",
    },
    {
      terms: { width: 1 },
      minimum: sum<never>(stand.castor, scaled<never>(2, stand.wheel.trail)),
      open: "minimum",
      reason: "The castors stand away from the hub with their swivel pins on the legs.",
    },
  ];
}
