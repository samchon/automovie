import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";
import { HAIRBRUSH_PIN } from "./HAIRBRUSH_PIN";

type Dimension = AutoMovieArchetypeHairCare.Dimension;
type Anchor = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelAnchor,
  Dimension
>;

/** One ball-tipped bristle between its root and the centre of its tip. */
export function declareHairbrushPin(
  id: string,
  from: Anchor,
  to: Anchor,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> {
  return {
    id,
    shape: { type: "strut", radius: HAIRBRUSH_PIN, round: true, from, to },
    color: "#201c1a",
    surface: "plastic",
  };
}
