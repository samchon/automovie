import type { IAutoMovieModelDeclaration, IAutoMovieModelElement } from "@automovie/interface";

import type { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";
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
export function limpNet<D extends string>(
  mesh: AutoMovieArchetypeFieldGoal.IMesh,
  size: { readonly pitch: number; readonly twine: IAutoMovieModelDeclaration.IBind<number, D> },
  held: readonly string[],
  carries: readonly string[],
): Pick<IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>, "massPer" | "yields"> {
  return {
    massPer: { squareMetre: mesh.weight, across: "z" },
    yields: {
      type: "sheet", along: "y", held, carries,
      fabric: mesh.fabric, source: mesh.source, open: netOpening<D>(size),
    },
  };
}
