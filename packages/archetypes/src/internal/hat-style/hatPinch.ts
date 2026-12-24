import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";

/**
 * A precision handle where fingers pinch a hat's edge.
 *
 * The fingers close square to both directions of the frame, so the cloth's
 * thickness lies across them.
 *
 * @param id The site's name.
 * @param at The pinch, its `+Y` out of the cloth past the edge and its `+X` the
 *   way the edge runs.
 * @param aperture The pinched thickness.
 * @returns The site declaration.
 */
export function hatPinch(
  id: Affordance,
  at: IAutoMovieModelDeclaration.INode<IAutoMovieModelAnchor, Dimension>,
  aperture: IAutoMovieModelDeclaration.IBind<number, Dimension>,
): IAutoMovieModelDeclaration.INode<
  IAutoMovieModelSite<Affordance>,
  Dimension
> {
  return {
    id,
    kind: "handle",
    symmetry: "none",
    at,
    grip: "precision",
    aperture,
  };
}
type Dimension = AutoMovieArchetypeHat.Dimension;

type Affordance = AutoMovieArchetypeHat.Affordance;
