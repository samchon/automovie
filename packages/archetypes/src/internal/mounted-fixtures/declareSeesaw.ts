import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSeesaw } from "../../models/architecture/structure/AutoMovieArchetypeSeesaw";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { SEESAW_UNITS } from "./SEESAW_UNITS";

type Dimension = AutoMovieArchetypeSeesaw.Dimension;

/** The fixed post a seesaw's beam rocks on. */
export function declareSeesaw(
  params: AutoMovieArchetypeSeesaw.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSeesaw.Affordance, Dimension> {
  const { pivot, length, beamDepth, postWidth, mass } = params;
  const post = quantity<Dimension>("postWidth");
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "seesaw",
    name: "seesaw",
    draw: authoredDraw<Dimension>(
      "seesaw",
      SEESAW_UNITS,
      { pivot, length, beamDepth, postWidth, mass },
      undefined,
      [
        {
          terms: { pivot: 1, beamDepth: -0.5 },
          minimum: 0.001,
          reason: "The beam rocks above the ground.",
        },
        {
          terms: { length: 1, postWidth: -1 },
          minimum: 0.001,
          reason: "The beam reaches beyond its post.",
        },
      ],
    ),
    parts: [
      {
        id: "post",
        color: "#c1121f",
        shape: {
          type: "box",
          width: post,
          height: difference(
            quantity<Dimension>("pivot"),
            scaled(0.5, quantity<Dimension>("beamDepth")),
          ),
          depth: post,
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "post", align: { y: "min" } } },
    ],
    sites: touching([
      {
        id: "bearing",
        kind: "socket",
        at: { part: "post", align: { y: "max" } },
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}
