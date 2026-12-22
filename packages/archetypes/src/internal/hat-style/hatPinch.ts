import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";
import type { WornAmount } from "../worn-shared/WornAmount";

type Dimension = AutoMovieArchetypeHat.Dimension;
type Affordance = AutoMovieArchetypeHat.Affordance;
type Amount = WornAmount<Dimension>;

/**
 * A precision handle where fingers pinch a hat's edge.
 *
 * @param id The site's name.
 * @param offset Where the pinch lies in the model.
 * @param facing The way out of the pinch and the way the edge runs.
 * @param aperture The pinched thickness.
 * @returns The site declaration.
 */
export function hatPinch(
  id: Affordance,
  offset: { x?: Amount; y?: Amount; z?: Amount },
  facing: { out: IAutoMovieVector3; along: IAutoMovieVector3 },
  aperture: Amount,
): IAutoMovieModelDeclaration.INode<
  IAutoMovieModelSite<Affordance>,
  Dimension
> {
  return {
    id,
    kind: "handle",
    symmetry: "none",
    at: { part: null, offset, facing },
    grip: "precision",
    aperture,
  };
}
