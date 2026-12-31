import type { IAutoMovieModelDeclaration, IAutoMoviePartSurface } from "@automovie/interface";

import type { IObjectPart } from "./IObjectPart";
import { placedPort } from "./placedPort";

/** The site that an object states at a place. */
export function placedSurface(
  site: IObjectPart.ISite,
): IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string> {
  return {
    frame: placedPort(site).frame,
    surface: site.surface,
    ...(site.width !== undefined ? { width: site.width } : {}),
    ...(site.depth !== undefined ? { depth: site.depth } : {}),
    ...(site.height !== undefined ? { height: site.height } : {}),
    ...(site.holds !== undefined ? { holds: site.holds } : {}),
    ...(site.matter !== undefined ? { material: site.matter } : {}),
  };
}
