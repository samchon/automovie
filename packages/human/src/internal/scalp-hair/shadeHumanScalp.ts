import type { IAutoMovieMesh } from "@automovie/interface";

import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import type { IHumanHairShade } from "./IHumanHairShade";
import type { coverHumanScalp } from "./coverHumanScalp";
import { prepareHumanScalpTint } from "./prepareHumanScalpTint";

/** Apply hair shadow and optional root pigment to an isolated skin. */
export function shadeHumanScalp(
  mesh: Pick<IAutoMovieMesh, "colors" | "indices" | "normals" | "physicalVertices" | "positions">,
  reach: IHumanHairShade["reach"],
  rides: (vertex: number) => number,
  dye?: { readonly cover: ReturnType<typeof coverHumanScalp>; readonly factors: readonly [number, number, number] },
  findings?: IHumanAppearanceFinding[],
): number[] {
  return prepareHumanScalpTint(mesh, rides)(reach, dye?.cover, findings)(dye?.factors);
}
