import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBench } from "../../models/gym/AutoMovieArchetypeBench";
import { BENCH_UNITS } from "./BENCH_UNITS";
import { declareAdjustableBench } from "./declareAdjustableBench";

/** Declare a weight bench whose back and seat tilt. */
export function createAdjustableBench(
  params: AutoMovieArchetypeBench.IAdjustableParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBench.Affordance,
  AutoMovieArchetypeBench.Dimension
> {
  const { location: _location, id: _id, kind: _kind, squeeze: _squeeze, ...fixed } = params;
  const span = {
    minimum: 0,
    maximum: null,
    required: true,
    unit: "m",
    source: "Measured adjustable bench dimensions.",
  } as const;
  const size = { ...span, open: "minimum" } as const;
  const turned = {
    minimum: 0,
    maximum: 90,
    required: true,
    unit: "degrees",
    source: "Angle from level to upright.",
  } as const;
  const rollers: boolean = params.rollerLength !== undefined;
  const tilts: boolean = params.tilt !== 0;
  return declareAdjustableBench({
    family: "bench",
    units: BENCH_UNITS,
    seed,
    fixed,
    limits: {
      back: size,
      seat: size,
      gap: span,
      width: size,
      height: size,
      pad: size,
      axle: size,
      tube: size,
      backInset: { ...span, maximum: "back" },
      seatInset: { ...span, maximum: "seat" },
      frontFoot: size,
      rearFoot: size,
      front: size,
      rear: size,
      prop: size,
      propFoot: { ...size, maximum: "rear" },
      incline: { ...turned, open: "minimum" },
      decline: turned,
      tilt: turned,
      mass: { ...size, unit: "kg", source: "Weighed bench." },
      padMass: { ...size, open: "both", maximum: "mass", unit: "kg", source: "Both pads weighed together." },
      ...(rollers
        ? { rollerLength: size, rollerDiameter: size, rollerHeight: size, rollerReach: span }
        : {}),
    },
    laws: {
      drop: { operator: "+", left: { dimension: "pad" }, right: { operator: "*", left: 0.5, right: { dimension: "axle" } } },
      backNose: { type: "distance", offsets: ["backInset", "drop"] },
      seatNose: { type: "distance", offsets: ["seatInset", "drop"] },
      behindAxle: { operator: "-", left: { dimension: "back" }, right: { dimension: "backInset" } },
      dip: { operator: "-", left: 90, right: { dimension: "decline" } },
      fall: { type: "projection", length: "behindAxle", angle: "dip" },
    },
    constraints: [
      { terms: { backInset: 1, prop: 1, back: -1 }, maximum: 0, reason: "The support stands under the back pad." },
      { terms: { backNose: 1, drop: 1, tube: 2.5, height: -1 }, maximum: 0, reason: "The yoke that carries the back's axle stands over the spine." },
      { terms: { seatNose: 1, drop: 1, tube: 2.5, height: -1 }, maximum: 0, reason: "The yoke that carries the seat's axle stands over the spine." },
      ...(rollers
        ? [{ terms: { rollerDiameter: 0.5, rollerHeight: -1 }, maximum: 0, reason: "The leg roller clears the floor." }]
        : []),
      // @todo The rows below are clearances of this one model. They take the
      // farthest place of a corner on its whole circle, so a back that rises only
      // a little is held to a slightly wider gap than it needs. They go when the
      // compiler can hold parts clear of one another through a joint's travel.
      {
        terms: {
          backNose: 1, backInset: -1, gap: -1,
          ...(tilts ? { seatNose: 1, seatInset: -1 } : {}),
        },
        maximum: 0,
        reason: "The inner edges of the two pads pass each other as they turn.",
      },
      { terms: { fall: 1, drop: 1, tube: 1, height: -1 }, maximum: 0, reason: "The lowered head end stays above the base." },
    ],
  }, params);
}
