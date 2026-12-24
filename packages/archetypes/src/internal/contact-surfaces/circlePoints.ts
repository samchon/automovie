import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";

type Bind = IAutoMovieModelDeclaration.IBind<number, string>;

/** Points spread evenly on a circle about the origin of the XZ plane. */
export function circlePoints(
  radius: Bind,
  count: number,
): readonly Readonly<{ x: Bind; z: Bind }>[] {
  const share = (factor: number): Bind =>
    typeof radius === "number" ? factor * radius : scaled(factor, radius);
  return Array.from({ length: count }, (_, index: number) => {
    const angle: number = (2 * Math.PI * index) / count;
    return { x: share(Math.cos(angle)), z: share(Math.sin(angle)) };
  });
}
