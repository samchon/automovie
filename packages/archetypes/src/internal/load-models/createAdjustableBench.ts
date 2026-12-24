import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBench } from "../../models/gym/AutoMovieArchetypeBench";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { projected } from "../authored-measures/projected";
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
  const { location: _location, id: _id, squeeze: _squeeze, ...fixed } = params;
  /** From nothing up to another size, or without an end. */
  const upTo = (maximum: Dimension | null, source: string) =>
    ({ minimum: 0, maximum, required: true, unit: "m", source }) as const;
  const turned = {
    minimum: 0,
    maximum: 90,
    required: true,
    unit: "degrees",
    source: "A pad turns between level and upright.",
  } as const;
  const rollers: boolean = params.rollerLength !== undefined;
  const tilts: boolean = params.tilt !== 0;
  return declareAdjustableBench({
    family: "bench",
    units: BENCH_UNITS,
    seed,
    fixed,
    limits: {
      ...authoredLimits<Dimension>(BENCH_UNITS, {
        back: "The back pad has a length.",
        seat: "The seat pad has a length.",
        width: "The pads have a width.",
        height: "The pads lie over the floor.",
        pad: "A pad has a thickness.",
        axle: "An axle is a round bar.",
        tube: "The base is built of tubes.",
        frontFoot: "The front foot reaches to both sides.",
        rearFoot: "The rear foot reaches to both sides.",
        front: "The front foot stands ahead of the pads' middle.",
        rear: "The rear foot stands behind it.",
        prop: "The support meets the back pad behind its axle.",
        mass: "The bench has a weight.",
        ...(rollers
          ? {
              rollerLength: "The leg roller reaches to both shins.",
              rollerDiameter: "The leg roller is round.",
              rollerHeight: "The leg roller lies over the floor.",
            }
          : {}),
      }),
      gap: upTo(null, "The two pads touch or stand apart."),
      backInset: upTo("back", "The back pad's axle lies under the pad."),
      seatInset: upTo("seat", "The seat pad's axle lies under the pad."),
      propFoot: { ...authoredLimit<Dimension>("m", "The support stands on the spine."), maximum: "rear" },
      incline: { ...turned, open: "minimum" },
      decline: turned,
      tilt: turned,
      padMass: { ...authoredLimit<Dimension>("kg", "The pads are a part of the bench's weight."), open: "both", maximum: "mass" },
      ...(rollers ? { rollerReach: upTo(null, "The leg roller lies ahead of the seat.") } : {}),
    },
    laws: {
      drop: { operator: "+", left: { dimension: "pad" }, right: { operator: "*", left: 0.5, right: { dimension: "axle" } } },
      backNose: { type: "distance", offsets: ["backInset", "drop"] },
      seatNose: { type: "distance", offsets: ["seatInset", "drop"] },
      behindAxle: { operator: "-", left: { dimension: "back" }, right: { dimension: "backInset" } },
      dip: { operator: "-", left: 90, right: { dimension: "decline" } },
      fall: projected("behindAxle", "dip"),
    },
    constraints: [
      { terms: { backInset: 1, prop: 1, back: -1 }, maximum: 0, reason: "The support stands under the back pad." },
      { terms: { backNose: 1, drop: 1, tube: 2.5, height: -1 }, maximum: 0, reason: "The yoke that carries the back's axle stands over the spine." },
      { terms: { seatNose: 1, drop: 1, tube: 2.5, height: -1 }, maximum: 0, reason: "The yoke that carries the seat's axle stands over the spine." },
      ...(rollers
        ? [{ terms: { rollerDiameter: 0.5, rollerHeight: -1 }, maximum: 0, reason: "The leg roller clears the floor." }]
        : []),
      // The rows below take the farthest place of a corner on its whole circle,
      // so a back that rises only a little is held to a slightly wider gap than
      // it needs.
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

type Dimension = AutoMovieArchetypeBench.Dimension;
