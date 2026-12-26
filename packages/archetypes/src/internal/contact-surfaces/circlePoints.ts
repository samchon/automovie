import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Points spread evenly on a circle about the origin of the XZ plane. */
export function circlePoints<D extends string>(
  radius: Bind<D>,
  count: number,
): readonly Readonly<{ x: Bind<D>; z: Bind<D> }>[] {
  return Array.from({ length: count }, (_, index: number) => {
    const turn: number = (360 * index) / count;
    return {
      x: { operator: "*", left: { function: "cos", of: turn }, right: radius },
      z: { operator: "*", left: { function: "sin", of: turn }, right: radius },
    };
  });
}

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
