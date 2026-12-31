import type { IStandingBodies } from "../IStandingBodies";
import type { PartMeasure } from "./PartMeasure";
import type { PartPoint } from "./PartPoint";
import { minus } from "./minus";
import { plus } from "./plus";
import { product } from "./product";

/** A pair of directions turned about an axis of their enclosing frame. */
export function turning(
  axis: "x" | "y" | "z",
  degrees: PartMeasure,
  first: Required<IStandingBodies.IFacing>,
): IStandingBodies.IFacing {
  const sine: PartMeasure = { function: "sin", of: degrees };
  const cosine: PartMeasure = { function: "cos", of: degrees };
  function turned([x, y, z]: PartPoint): PartPoint {
    switch (axis) {
      case "x": return [x, minus(product(cosine, y), product(sine, z)), plus(product(sine, y), product(cosine, z))];
      case "y": return [plus(product(cosine, x), product(sine, z)), y, minus(product(cosine, z), product(sine, x))];
      case "z": return [minus(product(cosine, x), product(sine, y)), plus(product(sine, x), product(cosine, y)), z];
    }
  }
  return { out: turned(first.out), along: turned(first.along) };
}
