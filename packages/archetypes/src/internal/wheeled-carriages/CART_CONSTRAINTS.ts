import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

import { CART_RICKSHAW_SEAT_WIDTH } from "./CART_RICKSHAW_SEAT_WIDTH";
import { CART_WHEEL_CONSTRAINTS } from "./CART_WHEEL_CONSTRAINTS";

/** The pole between its hounds ahead of a four-wheeler's front axle. */
const POLE: readonly IAutoMovieModelConstraint<AutoMovieArchetypeCart.Dimension>[] = [
  {
    terms: { axleDiameter: 1, houndDiameter: -1 },
    minimum: 0,
    reason: "The hounds turn under what stands on the front axle.",
  },
  {
    terms: { poleHitch: 1, poleDiameter: -1 },
    minimum: 0,
    reason: "The pole's own end stays ahead of what stands on the front axle as the pole rises.",
  },
];

/** The rows that couple a kind's dimensions, so that its parts keep a length. */
export const CART_CONSTRAINTS: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeCart.Kind,
      readonly IAutoMovieModelConstraint<AutoMovieArchetypeCart.Dimension>[]
    >
  >
> = {
  trolley: [
    {
      terms: { castorRise: 1, castorLeg: -1 },
      minimum: 0,
      reason: "A castor's crown stands over its wheel, half a fork leg clear of it.",
    },
    {
      terms: {
        handleHeight: 1, gripDiameter: -0.5, rimDrop: -1, basketDepth: -1,
        wheelDiameter: -1, castorRise: -1, frameTube: -1,
      },
      minimum: 0,
      reason: "The basket hangs between the push bar and the chassis.",
    },
    {
      terms: { length: 1, rearGap: -1, castorSetback: -2 },
      minimum: 0,
      reason: "The front castors stand ahead of the rear ones.",
    },
  ],
  wheelbarrow: [
    {
      terms: { trayLength: 1, trayFloorLength: -1, trayNose: -1 },
      minimum: 0,
      reason: "The tray opens upward at its back as at its front.",
    },
    {
      terms: { width: 1, trayFloorWidth: -1 },
      minimum: 0,
      reason: "The tray opens upward at its sides.",
    },
    {
      terms: { trayHeight: 1, frameTube: -1 },
      minimum: 0,
      reason: "The tray lies on the frame, above the ground.",
    },
    {
      terms: { handleHeight: 1, trayHeight: -1 },
      minimum: 0,
      reason: "The handles rise from the frame under the tray.",
    },
  ],
  cart: CART_WHEEL_CONSTRAINTS,
  rickshaw: [
    ...CART_WHEEL_CONSTRAINTS,
    {
      terms: { width: 1, wheelWidth: -1, hubLength: -1 },
      minimum: CART_RICKSHAW_SEAT_WIDTH,
      reason: "The seat lies between the wheels' hubs.",
    },
  ],
  chariot: [
    ...CART_WHEEL_CONSTRAINTS,
    {
      terms: { track: 1, hubLength: -1, floorWidth: -1 },
      minimum: 0.02,
      reason: "The floor and its siding lie between the wheels' hubs.",
    },
  ],
  limber: [
    ...CART_WHEEL_CONSTRAINTS,
    {
      terms: { track: 1, hubLength: -1, chestLength: -1, board: -2 },
      minimum: 0,
      reason: "The chest lies between the wheels' hubs.",
    },
    {
      terms: { frameRear: 1, chestWidth: -0.5, board: -1 },
      minimum: 0,
      reason: "The chest stands on the frame.",
    },
    {
      terms: { length: 1, frameRear: -1, chestWidth: -0.5, board: -1 },
      minimum: 0,
      reason: "The chest stands on the frame ahead of the axle too.",
    },
  ],
  wagon: [
    ...CART_WHEEL_CONSTRAINTS,
    ...POLE,
    {
      terms: { frontWheelDiameter: 0.5, tyreDepth: -1, rimDepth: -1, hubDiameter: -0.5 },
      minimum: 0.01,
      reason: "A front wheel's spokes reach from its hub to its rim.",
    },
    {
      terms: { track: 1, hubLength: -1, width: -1, board: -2 },
      minimum: 0,
      reason: "The body stands between the wheels' hubs.",
    },
    {
      terms: {
        wheelDiameter: 0.5, bedRise: 1, floorBoard: -1, frontWheelDiameter: -0.5, axleDiameter: -0.5,
      },
      minimum: 0.01,
      reason: "The bed's floor lies over the front axle.",
    },
    {
      terms: { bedRise: 1, floorBoard: -1, axleDiameter: -0.5 },
      minimum: 0,
      reason: "The bed's floor lies over the hind axle.",
    },
    {
      terms: { length: 0.5, wheelbase: -0.5, board: 1, poleHitch: -1 },
      minimum: 0,
      reason: "The bed reaches ahead of the tongue's hinge, where the raised tongue meets it.",
    },
  ],
  carriage: [
    ...CART_WHEEL_CONSTRAINTS,
    ...POLE,
    {
      terms: { frontWheelDiameter: 0.5, tyreDepth: -1, rimDepth: -1, hubDiameter: -0.5 },
      minimum: 0.01,
      reason: "A front wheel's spokes reach from its hub to its rim.",
    },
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
  ],
};
