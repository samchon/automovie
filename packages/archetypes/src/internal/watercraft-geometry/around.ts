import type {
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHullSection } from "./IHullSection";

/** A section's corners from the right rim round the bottom to the left rim. */
export function around(
  z: number,
  corners: IHullSection.Corners,
): IAutoMovieVector3[];
export function around<D extends string>(
  z: Bound<number, D>,
  corners: Bound<IHullSection.Corners, D>,
): Bound<IAutoMovieVector3, D>[];
export function around<D extends string>(
  z: Bound<number, D>,
  corners: Bound<IHullSection.Corners, D>,
): Bound<IAutoMovieVector3, D>[] {
  return [
    ...corners.map(([x, y]) => ({ x: negate<D>(x), y, z })),
    ...[...corners].reverse().map(([x, y]) => ({ x, y, z })),
  ];
}

type Bound<Value, D extends string> = IAutoMovieModelDeclaration.IBind<Value, D>;

function negate<D extends string>(
  value: Bound<number, D>,
): Bound<number, D> {
  return typeof value === "number"
    ? (-value as Bound<number, D>)
    : ({ operator: "*", left: -1, right: value } as Bound<number, D>);
}
