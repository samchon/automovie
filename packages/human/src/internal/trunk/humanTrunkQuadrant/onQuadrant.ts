import type { IAutoMovieArcLengthJet, IAutoMovieHumanTrunkQuadrant, IAutoMovieHumanTrunkSection } from "@automovie/interface";
import { AutoMovieHumanSeam } from "../../../lofting/AutoMovieHumanSeam";

import { quadrant } from "./quadrant";
import { depth } from "./depth";
import { square } from "./square";
import { fold } from "./fold";

export function onQuadrant(
  s: IAutoMovieHumanTrunkSection,
  side: IAutoMovieHumanTrunkQuadrant.Side,
  zeta: number,
  folded: boolean = true,
): IAutoMovieArcLengthJet {
  const [xi, x1, x2]: [number, number, number] = quadrant(
    zeta,
    square(s, side),
  );
  const d: number = depth(s, side);
  const sign: number = side === "front" ? 1 : -1;
  const z: number = s.width * zeta;
  const [f0, f1, f2]: [number, number, number] = folded
    ? fold(s, side, z)
    : [0, 0, 0];

  // With x(z) = middle + sign (d xi(z / w) - fold(z)), its derivatives in z
  // follow by the chain rule; the front runs with z rising and the back
  // against it, which changes the sign of the first derivative only.
  const point: number[] = [s.middle + sign * (d * xi - f0), z];
  const dx: number = sign * ((d * x1) / s.width - f1);
  const ddx: number = sign * ((d * x2) / (s.width * s.width) - f2);
  const run: number = side === "front" ? 1 : -1;

  return AutoMovieHumanSeam.publish(point, [run * dx, run], [ddx, 0]);
}
