import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";
import { quantity } from "../authored-measures/quantity";

/** One ball-tipped bristle between its root and the centre of its tip. */
export function declareHairbrushPin(
  id: string,
  from: Anchor,
  to: Anchor,
  color: string,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> {
  return {
    id,
    shape: {
      type: "strut",
      radius: quantity<Dimension>("bristleRadius"),
      round: true,
      from,
      to,
    },
    color,
    surface: "plastic",
  };
}
type Dimension = AutoMovieArchetypeHairCare.Dimension;

type Anchor = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelAnchor,
  Dimension
>;
