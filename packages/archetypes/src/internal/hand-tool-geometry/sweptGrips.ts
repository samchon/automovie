import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { quantity } from "../authored-measures/quantity";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";

/** The two hands' places on the shaft of a broom or a mop, at stated heights. */
export function sweptGrips(): readonly Site[] {
  return (["upperGrip", "lowerGrip"] as const).map(
    (id): Site => ({
      id,
      kind: "handle",
      symmetry: "round",
      at: {
        part: null,
        offset: { y: quantity<LongImplementDrawDimension>(`${id}Height`) },
        facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
      },
      grip: "power",
      aperture: quantity<LongImplementDrawDimension>("shaftDiameter"),
    }),
  );
}
type Grip = "upperGrip" | "lowerGrip";

type Site = IAutoMovieModelDeclaration.INode<
  IAutoMovieModelSite<Grip>,
  LongImplementDrawDimension
>;
