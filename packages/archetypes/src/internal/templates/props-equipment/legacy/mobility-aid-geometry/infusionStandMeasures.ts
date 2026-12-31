import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeInfusionStand } from "../../../../../templates/props/AutoMovieArchetypeInfusionStand";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/** Common bearings and tube lengths for one radial leg and one hook, in metres. */
export function infusionStandMeasures<D extends string>(
  { castor, leg, outer, inner, wheel, hooks, hook, lowest }: AutoMovieArchetypeInfusionStand.IStand,
  width: IAutoMovieModelDeclaration.IExpression<D>,
) {
  const half = (value: number) => scaled<never>(0.5, value);
  const hub = sum<never>(sum<never>(castor, wheel.gap), half(leg));
  const axle = scaled(0.5, difference<D>(width, castor));
  const tube = difference<never>(lowest, hub);
  const present = { operator: ">", left: hooks, right: 0 } as const;
  const hookRadius = half(hook.wire);
  // The hand ends below the underside of the wire. A bare tube has no such obstruction.
  const drop = scaled<never>(present, sum<never>(hook.drop, hookRadius));
  const held = difference<never>(difference<never>(tube, outer), drop);
  return {
    hub,
    axle,
    tube,
    held,
    hookRadius,
    swivel: difference(axle, wheel.trail),
    fork: half(wheel.fork),
    arm: sum(half(wheel.width), half(wheel.gap)),
    yoke: sum<D>(castor, half(wheel.gap)),
    legRadius: half(leg),
    wheelRadius: half(castor),
    wheelHalf: half(wheel.width),
    bore: half(inner),
    hookY: difference(hookRadius, hook.drop),
    hookZ: difference(hook.reach, hookRadius),
    gripDrop: sum(drop, scaled(0.5, held)),
  };
}
