import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { TabletopStackContact } from "./TabletopStackContact";

/**
 * The stacking and pickup sites of a small piece resting on its underside: the
 * two sockets on its underside and its upper face, and the pinch on its upper
 * face.
 *
 * @param part The piece's only part.
 * @param aperture Width the fingertips close across, in metres.
 */
export function declareTabletopSites<Dimension extends string = never>(
  part: string,
  aperture: number | IAutoMovieModelDeclaration.IQuantity<Dimension>,
): readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<TabletopStackContact>, Dimension>[] {
  return [
    {
      id: "grip",
      symmetry: "round",
      at: { part, align: { y: "max" } },
      grip: "precision",
      aperture,
      length: aperture,
    },
    { id: "rest", at: { part, align: { y: "min" } } },
    { id: "top", at: { part, align: { y: "max" } } },
  ];
}
