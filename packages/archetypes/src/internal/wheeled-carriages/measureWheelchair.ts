import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/**
 * The places several parts of one chair share, metres.
 *
 * @param rims Whether a handrim stands outside each rear wheel.
 */
export function measureWheelchair(rims: boolean): {
  /** The rear wheels' radius, the height of their axle. */
  wheel: Value;
  /** Half the seat's width. */
  halfSeat: Value;
  /** The side frames' middle from the centre plane, inside the seat's edge. */
  frame: Value;
  /** The rear tyres' middle from the centre plane. */
  tyre: Value;
  /** The front posts and the casters' pins ahead of the rear axle. */
  pin: Value;
  /** The underside of the frame that the casters are fixed to. */
  under: Value;
  /** The lower rails' middle above the ground. */
  lower: Value;
  /**
   * A place so far below the seat's slope and so far to the side, at the seat's
   * front edge or over the rear axle, its `+Y` out of the seat.
   */
  seatAt: (end: "front" | "rear", below: Value, x?: Value) => Anchor;
} {
  const tube: Value = quantity<Dimension>("frameTube");
  const tilt: Value = quantity<Dimension>("seatTilt");
  const halfSeat: Value = scaled(0.5, quantity<Dimension>("seatWidth"));
  const under: Value = sum(
    quantity<Dimension>("casterDiameter"),
    quantity<Dimension>("casterRise"),
  );
  const rim: Value = rims
    ? sum(quantity<Dimension>("rimGap"), quantity<Dimension>("rimTube"))
    : 0;
  // The sheet gives the seat's height at its front edge and its depth level. The
  // seat falls rearward from there to the plane through the rear axle.
  const edge = {
    y: quantity<Dimension>("seatHeight"),
    z: quantity<Dimension>("seatDepth"),
  };
  return {
    wheel: scaled(0.5, quantity<Dimension>("wheelDiameter")),
    halfSeat,
    frame: difference(halfSeat, scaled(0.5, tube)),
    tyre: difference(
      difference(scaled(0.5, quantity<Dimension>("width")), rim),
      scaled(0.5, quantity<Dimension>("tyreWidth")),
    ),
    pin: difference(
      quantity<Dimension>("seatDepth"),
      quantity<Dimension>("casterSetback"),
    ),
    under,
    lower: sum(under, scaled(0.5, tube)),
    seatAt: (end, below, x = 0) =>
      end === "front"
        ? {
            part: null,
            offset: { x, ...edge },
            turn: { x: scaled(-1, tilt) },
            reach: { y: scaled(-1, below) },
          }
        : {
            part: null,
            cast: {
              from: {
                part: null,
                offset: edge,
                turn: { x: scaled(-1, sum(90, tilt)) },
              },
              stop: {
                plane: { part: null, facing: { out: { x: 0, y: 0, z: 1 } } },
              },
            },
            axes: "model",
            offset: { x },
            turn: { x: scaled(-1, tilt) },
            reach: { y: scaled(-1, below) },
          },
  };
}
type Dimension = AutoMovieArchetypeWheelchair.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;
