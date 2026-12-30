import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "./IObjectPart";
import { product } from "./product";

type Measure = IObjectPart.Measure;

/**
 * The axis of a long round thing that lies along `+Z` on two of its edges, as a brush lies on the
 * flat end of its handle and on its widest bristles.
 *
 * The lower point of the first edge is at the origin. Nothing between the two edges may be wider
 * than the straight line from one to the other.
 *
 * @param first Radius of the edge at the origin, metres.
 * @param second Radius of the other edge, metres.
 * @param apart The way between them along the axis, metres.
 */
export function ringAxis(first: Measure, second: Measure, apart: Measure): {
  /** A place on the axis by its way from the first edge, metres. */
  readonly place: (along: Measure) => IObjectPart.Point;

  /** Turns the grip's `+X` along the axis. */
  readonly grip: NonNullable<IObjectPart.IPlaced["turns"]>;

  /** Turns `+Y` along the axis, and `+Z` to the side toward the ground. */
  readonly rod: NonNullable<IObjectPart.IPlaced["turns"]>;
} {
  const rise: Measure = {
    function: "atan",
    of: quotient<string>(difference<string>(second, first), apart),
  };
  const sine: Measure = { function: "sin", of: rise };
  const cosine: Measure = { function: "cos", of: rise };
  const tilt = { axis: "x", degrees: scaled<string>(-1, rise) } as const;
  return {
    place: (along) => [
      0,
      sum<string>(product<string>(along, sine), product<string>(first, cosine)),
      difference<string>(product<string>(along, cosine), product<string>(first, sine)),
    ],
    grip: [tilt, { axis: "y", degrees: -90 }],
    rod: [tilt, { axis: "x", degrees: 90 }],
  };
}
