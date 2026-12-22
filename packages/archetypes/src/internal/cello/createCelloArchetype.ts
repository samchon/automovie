import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { declareCelloBody } from "./declareCelloBody";
import { declareCelloBow } from "./declareCelloBow";
import { CELLO_UNITS } from "./CELLO_UNITS";

type Dimension = AutoMovieArchetypeCello.Dimension;

/** A full-size cello or its bow. */
export function createCelloArchetype(
  params: AutoMovieArchetypeCello.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCello.Affordance, Dimension> {
  const draw = authoredKindDraw<Dimension, AutoMovieArchetypeCello.Kind>(
    "cello",
    CELLO_UNITS,
    {
      cello: ["bodyLength", "lowerBout", "waist", "upperBout", "bodyDepth", "neckLength", "neckWidth", "endpinLength", "bridgeHeight", "stringSpacing", "mass"],
      bow: ["length", "stickDiameter", "hairDrop", "frogLength", "mass"],
    },
    params.kind,
    params,
    seed,
    params.kind === "cello"
      ? [
          { terms: { upperBout: 1, waist: -1 }, minimum: 0, reason: "The waist is narrower than the upper bout." },
          { terms: { lowerBout: 1, upperBout: -1 }, minimum: 0, reason: "The lower bout is the widest." },
          { terms: { neckWidth: 1, stringSpacing: -3 }, minimum: 0, reason: "Four strings fit over the neck." },
        ]
      : [{ terms: { length: 1, frogLength: -3 }, minimum: 0, reason: "The frog is short beside the stick." }],
  );
  return params.kind === "cello"
    ? declareCelloBody(params, draw)
    : declareCelloBow(params, draw);
}
