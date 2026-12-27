import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "./IObjectPart";
import { product } from "./product";
import { rodPiece } from "./rodPiece";

type Measure = IObjectPart.Measure;

/**
 * A round rod from one place of the object to another one that lies higher.
 *
 * @param radius Its radius, metres.
 * @param from The middle of its lower end.
 * @param to The middle of its upper end, not straight below the lower one.
 * @param more Its matter and mass, what carries it, and `bore`, the inner radius of a pipe.
 */
export function rodBetween(
  radius: Measure,
  from: IObjectPart.Point,
  to: IObjectPart.Point,
  more: Omit<Parameters<typeof rodPiece>[2], "at" | "turn">,
): IObjectPart.IPiece {
  const way: IObjectPart.Point = [
    difference<string>(to[0], from[0]),
    difference<string>(to[1], from[1]),
    difference<string>(to[2], from[2]),
  ];
  const length: Measure = {
    function: "sqrt",
    of: sum<string>(
      product<string>(way[0], way[0]),
      sum<string>(product<string>(way[1], way[1]), product<string>(way[2], way[2])),
    ),
  };
  // The shortest turn of +Y to a direction d is (dz, 0, -dx, 1 + dy) at length 1. Multiplied by
  // the rod's length it is (wz, 0, -wx, l + wy), whose own length is sqrt(2 l (l + wy)).
  const whole: Measure = sum<string>(length, way[1]);
  const norm: Measure = {
    function: "sqrt",
    of: scaled<string>(2, product<string>(length, whole)),
  };
  const share = (value: Measure): Measure => ({ operator: "/", left: value, right: norm });
  const middle = (axis: 0 | 1 | 2): Measure =>
    scaled<string>(0.5, sum<string>(from[axis], to[axis]));
  return rodPiece(radius, length, {
    ...more,
    at: [middle(0), middle(1), middle(2)],
    turn: [share(way[2]), 0, share(scaled<string>(-1, way[0])), share(whole)],
  });
}
