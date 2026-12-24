import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

/** Points spread evenly on a circle about the origin of the XZ plane. */
export function circlePoints<D extends string>(
  radius: Bind<D>,
  count: number,
): readonly Readonly<{ x: Bind<D>; z: Bind<D> }>[] {
  const share = (factor: number): Bind<D> =>
    typeof radius === "number" ? factor * radius : scaled(factor, radius);
  return Array.from({ length: count }, (_, index: number) => {
    const angle: number = (2 * Math.PI * index) / count;
    return { x: share(Math.cos(angle)), z: share(Math.sin(angle)) };
  });
}
