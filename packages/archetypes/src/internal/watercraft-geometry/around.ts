import type {
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import type { IHullSection } from "./IHullSection";

/** A section's corners from the right rim round the bottom to the left rim. */
export function around<D extends string>(
  z: Bound<number, D>,
  corners: Bound<IHullSection.Corners, D>,
): Bound<IAutoMovieVector3, D>[] {
  return [
    ...corners.map(([x, y]) => ({ x: scaled<D>(-1, x), y, z })),
    ...[...corners].reverse().map(([x, y]) => ({ x, y, z })),
  ];
}

type Bound<Value, D extends string> = IAutoMovieModelDeclaration.IBind<Value, D>;
