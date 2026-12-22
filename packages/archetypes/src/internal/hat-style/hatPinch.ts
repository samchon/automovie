import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";

type Dimension = AutoMovieArchetypeHat.Dimension;
type Affordance = AutoMovieArchetypeHat.Affordance;
type Amount = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/**
 * A precision handle where fingers pinch a hat's edge.
 *
 * The fingers close square to both directions, so the cloth's thickness lies
 * across them.
 *
 * @param id The site's name.
 * @param offset Where the pinch lies in the model.
 * @param out The way out of the cloth past its edge.
 * @param along The way the edge runs.
 * @param aperture The pinched thickness.
 * @returns The site declaration.
 */
export function hatPinch(
  id: Affordance,
  offset: { x?: Amount; y?: Amount; z?: Amount },
  out: IAutoMovieVector3,
  along: IAutoMovieVector3,
  aperture: Amount,
): IAutoMovieModelDeclaration.INode<
  IAutoMovieModelSite<Affordance>,
  Dimension
> {
  return {
    id,
    kind: "handle",
    symmetry: "none",
    at: { part: null, offset, facing: { out, along } },
    grip: "precision",
    aperture,
  };
}
