import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { IHullSection } from "../../watercraft-geometry/IHullSection";
import { around } from "../../watercraft-geometry/around";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartSolid } from "../mechanism/IPartSolid";

/** A hull's wall, open at the top: two sides, two chines and a flat bottom. */
export function hullWall(
  material: IPartSolid["material"],
  sections: readonly IAutoMovieModelDeclaration.IBind<IHullSection, string>[],
): IPartSolid {
  return {
    ...BY_VOLUME,
    material,
    at: [0, 0, 0],
    shape: {
      type: "loft",
      outer: sections.map(({ z, outer }) => around<string>(z, outer)),
      inner: sections.map(({ z, inner }) => around<string>(z, inner)),
    },
  };
}
