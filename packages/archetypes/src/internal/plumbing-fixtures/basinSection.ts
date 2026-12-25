import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSanitary } from "../../models/architecture/interior/AutoMovieArchetypeSanitary";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeSanitary.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** The sections of an upright rectangular wall from its foot to its top. */
export function basinSection(width: Value, height: Value, depth: Value) {
  return [0, height].map((y) =>
    CORNERS.map(({ x, z }) => ({ x: scaled(x, width), y, z: scaled(z, depth) })),
  );
}

/** The corners of a rectangle round the origin, as shares of its sides. */
const CORNERS = [
  { x: -0.5, z: -0.5 },
  { x: 0.5, z: -0.5 },
  { x: 0.5, z: 0.5 },
  { x: -0.5, z: 0.5 },
] as const;
