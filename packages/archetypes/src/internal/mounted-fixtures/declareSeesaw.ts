import { SEESAW_UNITS } from "./SEESAW_UNITS";
import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeSeesaw } from "../../models/architecture/structure/AutoMovieArchetypeSeesaw";

/** The fixed post a seesaw's beam rocks on, with the ground under the beam. */
export function declareSeesaw(
  params: AutoMovieArchetypeSeesaw.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSeesaw.Affordance,
  AutoMovieArchetypeSeesaw.Dimension
> {
  const { pivot, length, mass, beamDepth, postWidth, groundWidth } = params;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "seesaw",
    name: "seesaw",
    draw: {
      family: "seesaw",
      units: SEESAW_UNITS,
      fixed: { pivot, length, mass },
      limits: {
        pivot: { unit: "m", required: true, minimum: 0, open: "minimum", maximum: null, source: "Positive pivot height above the ground" },
        length: { unit: "m", required: true, minimum: postWidth, open: "minimum", maximum: null, source: "Beam extends beyond the support" },
      },
    },
    parts: [
      {
        id: "post",
        color: "#c1121f",
        shape: { type: "box", width: postWidth, height: pivot - beamDepth / 2, depth: postWidth },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "post", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "ground",
        kind: "surface",
        at: { part: null },
        width: groundWidth,
        depth: length,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
