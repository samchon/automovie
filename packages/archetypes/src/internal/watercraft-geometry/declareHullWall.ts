import type {
  IAutoMovieModelElement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";

/** One cross-section of an open hull, stated on the left and mirrored. */
export interface IHullSection {
  /** The section's place along the hull, metres, the bow `+Z`. */
  z: number;

  /** The rim, the chine and the bottom's corner, each `[out, up]`, metres. */
  outer: IHullSection.Corners;

  /** The same corners on the wall's inner face. */
  inner: IHullSection.Corners;
}
export namespace IHullSection {
  /** A rim, a chine and a bottom corner. */
  export type Corners = readonly [Corner, Corner, Corner];

  /** Out from the centre plane and up, metres. */
  export type Corner = readonly [number, number];
}

/** A hull's wall, open at the top: two sides, two chines and a flat bottom. */
export function declareHullWall(
  id: string,
  color: string,
  sections: readonly IHullSection[],
): IAutoMovieModelElement {
  return {
    id,
    shape: {
      type: "loft",
      outer: sections.map(({ z, outer }) => around(z, outer)),
      inner: sections.map(({ z, inner }) => around(z, inner)),
    },
    color,
  };
}

/** A section's corners from the right rim round the bottom to the left rim. */
export function around(
  z: number,
  corners: IHullSection.Corners,
): IAutoMovieVector3[] {
  return [
    ...corners.map(([x, y]) => ({ x: sumArchetypeTerms([-1, x]), y, z })),
    ...[...corners].reverse().map(([x, y]) => ({ x, y, z })),
  ];
}
