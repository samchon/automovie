import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_FRONT_CONSTRAINTS } from "./CART_FRONT_CONSTRAINTS";
import { CART_WHEEL_CONSTRAINTS } from "./CART_WHEEL_CONSTRAINTS";

/** The rows that couple a closed body, its doors and its driver's place to the wheels. */
export const CART_CABIN_CONSTRAINTS: readonly IAutoMovieModelConstraint<AutoMovieArchetypeCart.Dimension>[] = [
  ...CART_WHEEL_CONSTRAINTS,
  ...CART_FRONT_CONSTRAINTS,
  {
    // 0.05 m is left for the wall ahead of the door.
    terms: {
      wheelbase: 1, turnReach: -1, turnGap: -1, axleDiameter: -0.5, axleGap: -1,
      benchGap: -1, benchDepth: -1, pillar: -1, doorWidth: -1,
    },
    minimum: 0.05,
    reason: "The bench and the door fit between the hind axle and the turning front wheels.",
  },
  {
    // 0.05 m is left for the wall over the door.
    terms: { height: 1, board: -1, floorHeight: -1, doorHeight: -1 },
    minimum: 0.05,
    reason: "The doors end under the roof.",
  },
  {
    terms: { doorHeight: 1, sillHeight: -1, stile: -1 },
    minimum: 0.01,
    reason: "A door's window lies between its sill and its upper rail.",
  },
  {
    terms: { doorWidth: 1, stile: -2 },
    minimum: 0.01,
    reason: "A door's window lies between its stiles.",
  },
  {
    terms: { height: 1, board: -1, seatHeight: -1, backHeight: -1 },
    minimum: 0,
    reason: "The bench's back ends under the roof.",
  },
  {
    terms: { width: 0.5, hubLength: -1, hubGap: -1, benchGap: -1 },
    minimum: 0.01,
    reason: "The bench lies between the wheels' hubs.",
  },
  {
    terms: { boxHeight: 1, boxRise: -1, frontWheelDiameter: -1, turnGap: -1 },
    minimum: 0.01,
    reason: "The driver's box stands on a boot over the turning front wheels.",
  },
  {
    terms: { boxHeight: 1, footDrop: -1, footboard: -1, frontWheelDiameter: -1, turnGap: -1 },
    minimum: 0,
    reason: "The driver's footboard stands over the turning front wheels.",
  },
  {
    terms: { length: 1, wheelbase: -1, wheelDiameter: -0.5, boxDepth: -0.5 },
    minimum: 0.01,
    reason: "The driver's footboard reaches ahead of the box.",
  },
  {
    terms: { length: 1, wheelbase: -1, wheelDiameter: -0.5, frontWheelDiameter: -0.5 },
    minimum: 0,
    reason: "The driver's footboard reaches ahead of the front wheels.",
  },
];
