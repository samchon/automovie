import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalHullMass,
} from "@automovie/interface";

import { solidHullMass } from "./solidHullMass";

/** `solidHullMass` of a hull that is known to span a volume. Throws where it spans none. */
export function hullFacesMass(
  hull: Pick<IAutoMoviePhysicalHullFaces.IHull, "centre" | "faces">,
): IAutoMoviePhysicalHullMass.IResult {
  const mass: IAutoMoviePhysicalHullMass.IResult | null = solidHullMass(hull);
  if (mass === null) throw new Error("A hull must span a volume");
  return mass;
}
