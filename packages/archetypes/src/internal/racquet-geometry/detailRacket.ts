import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawingFinish,
} from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";
import { dressModel } from "../detail-forms/dressModel";
import { RACKET_SPORTS } from "./RACKET_SPORTS";
import { RACQUET_DRESSES } from "./RACQUET_DRESSES";

/** How far the edge of a head is worked at each share of its thickness, in halves of the thickness. */
const EDGES: Readonly<Record<AutoMovieArchetypeRacket.Build, IAutoMovieModelDrawingFinish.IEdge["stations"]>> = {
  // The tube of a frame is round outside, with a groove that the strings run in.
  strung: [[0, 0.5], [0.12, 0.2], [0.3, 0.02], [0.42, 0], [0.45, 0.08], [0.55, 0.08], [0.58, 0], [0.7, 0.02], [0.88, 0.2], [1, 0.5]],
  blade: [[0, 0.12], [0.12, 0], [0.88, 0], [1, 0.12]],
  // Two sheets of fibre over foam, inside a tube that goes round the head.
  core: [[0, 0.3], [0.05, 0.14], [0.14, 0.04], [0.26, 0], [0.74, 0], [0.86, 0.04], [0.95, 0.14], [1, 0.3]],
};

/** A racket with a wound or carved handle and the worked edge of its frame, blade or core. */
export function detailRacket(
  model: AutoMovieArchetypeRacket.IResult,
  { kind, build = kind === undefined ? "strung" : RACKET_SPORTS[kind].build }:
    Pick<AutoMovieArchetypeRacket.IParams, "kind" | "build">,
  detail: AutoMovieArchetypeDetail.TMode | undefined,
): IAutoMovieModelDeclaration<AutoMovieArchetypeRacket.Affordance, AutoMovieArchetypeRacket.Dimension> {
  return dressModel(model, detail, RACQUET_DRESSES[build], () => [
    {
      part: "head",
      form: {
        type: "finish",
        unit: "z",
        bodies: [{ form: { type: "edge", stations: EDGES[build] } }],
      },
    },
  ]);
}
