import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeWalker } from "../../models/props/equipment/AutoMovieArchetypeWalker";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/** The same seat, lever and axle clearances apply to a mounted rollator. */
export function rollatorFits(
  made: AutoMovieArchetypeWalker.IRollatorBuild,
): readonly IAutoMovieModelConstraint<Exclude<AutoMovieArchetypeWalker.RollatorDimension, "mass">>[] {
  const { grip: gripWidth, lever, rod } = made;
  return [
    {
      // A whole tube of air is left between the levers and the seat's rails.
      terms: {
        height: 1,
        seatHeight: -1,
        diameter: scaled<never>(-1, sum<never>(
          sum<never>(scaled<never>(0.5, gripWidth), lever.drop),
          sum<never>(scaled<never>(0.5, rod), 1),
        )),
      },
      minimum: 0,
      reason: "The grips stand above the seat and the brake levers.",
    },
    {
      // The front leg stands on its fork's crown.
      terms: {
        seatHeight: 1,
        wheelDiameter: -1,
        diameter: scaled<never>(-1, sum<never>(scaled<never>(0.5, rod), made.crownRise)),
      },
      minimum: 0,
      reason: "The wheels turn under the seat.",
    },
    {
      terms: { depth: 1, wheelDiameter: -1, seatDepth: -1, diameter: scaled<never>(-1, made.seatAhead) },
      minimum: 0,
      reason: "The seat fits between the axles.",
    },
    {
      terms: { width: 1, wheelWidth: -2, diameter: difference<never>(-1, scaled<never>(2, made.inset)) },
      minimum: 0,
      reason: "The two side frames do not meet.",
    },
    {
      terms: {
        width: 1,
        wheelWidth: -2,
        diameter: scaled<never>(-1, sum<never>(gripWidth, scaled<never>(2, made.inset))),
      },
      minimum: 0,
      open: "minimum",
      reason: "The two grip sleeves leave a gap between their inside faces.",
    },
    {
      terms: { diameter: difference<never>(gripWidth, 1) },
      minimum: 0,
      open: "minimum",
      reason: "The grip sleeve has a wall over its handle tube.",
    },
    {
      terms: { wheelDiameter: difference<never>(1, made.rim) },
      minimum: 0,
      open: "minimum",
      reason: "The tyre has a tread outside its rim.",
    },
    {
      terms: { wheelWidth: difference<never>(made.axle, scaled<never>(0.5, difference<never>(1, made.rimWidth))) },
      minimum: 0,
      open: "minimum",
      reason: "The axle reaches into the rim bore.",
    },
    {
      terms: { brakeTravel: lever.stop },
      minimum: 0,
      reason: "The brake cannot engage before the start of the squeeze.",
    },
    {
      terms: { brakeTravel: difference<never>(1, lever.stop) },
      minimum: 0,
      reason: "The brake engages by the end of the squeeze.",
    },
    {
      terms: { wheelDiameter: made.rim, diameter: scaled<never>(-1, rod) },
      minimum: 0,
      open: "minimum",
      reason: "The rim has material between its axle and the tyre.",
    },
    {
      terms: {
        gripLength: lever.reach,
        diameter: difference<never>(made.gripBehind, made.leverBehind),
      },
      minimum: 0,
      open: "minimum",
      reason: "The lever extends behind its hinge under the grip.",
    },
    {
      terms: {
        gripLength: lever.reach,
        diameter: difference<never>(difference<never>(made.gripBehind, made.leverBehind), rod),
      },
      minimum: 0,
      open: "minimum",
      reason: "The push point one rod diameter from the end lies behind the hinge.",
    },
  ];
}
