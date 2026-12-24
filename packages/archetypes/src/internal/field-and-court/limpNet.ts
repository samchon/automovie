import type { IAutoMovieModelElement } from "@automovie/interface";

import type { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";
import { sheetOf } from "../yielding-parts/sheetOf";
import { netOpening } from "./netOpening";

/**
 * The weight and the give of the panel behind a drawn net, whose twine goes along
 * with it. The panel lies in its own X and Y.
 *
 * @param mesh What the author measured of the net.
 * @param size The width of a mesh and of its twine, metres.
 * @param held Ids of the sites where the net is tied to the rigid rest.
 * @param carries Ids of the parts that draw the net.
 */
export function limpNet(
  mesh: AutoMovieArchetypeGoal.IMesh,
  size: { readonly pitch: number; readonly twine: number },
  held: readonly string[],
  carries: readonly string[],
): Pick<IAutoMovieModelElement, "massPer" | "yields"> {
  return {
    massPer: { squareMetre: mesh.weight, across: "z" },
    ...sheetOf(mesh, "y", held, { carries, open: netOpening(size) }),
  };
}
