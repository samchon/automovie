import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { CELLO_UNITS } from "./CELLO_UNITS";
import { declareCelloBody } from "./declareCelloBody";
import { declareCelloBow } from "./declareCelloBow";

type Dimension = AutoMovieArchetypeCello.Dimension;

const KINDS = {
  cello: [
    "bodyLength",
    "lowerBout",
    "waist",
    "upperBout",
    "bodyDepth",
    "bodyStop",
    "neckLength",
    "neckWidth",
    "endpinLength",
    "boardLength",
    "projection",
    "bridgeHeight",
    "stringSpacing",
    "mass",
  ],
  bow: ["length", "stickDiameter", "hairDrop", "frogLength", "mass"],
} as const satisfies Readonly<
  Record<AutoMovieArchetypeCello.Kind, readonly Dimension[]>
>;

/** A full-size cello or its bow. */
export function createCelloArchetype(
  params: AutoMovieArchetypeCello.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCello.Affordance, Dimension> {
  const draw = authoredKindDraw<Dimension, AutoMovieArchetypeCello.Kind>(
    "cello",
    CELLO_UNITS,
    KINDS,
    params.kind,
    params,
    seed,
    [
      {
        terms: { upperBout: 0.8, waist: -1.1 },
        minimum: 0,
        reason: "The waist is narrower than the upper bout.",
      },
      {
        terms: { lowerBout: 1, upperBout: -1 },
        minimum: 0,
        reason: "The lower bout is the widest.",
      },
      {
        terms: { neckWidth: 1, stringSpacing: -3 },
        minimum: 0,
        reason: "Four strings fit over the neck.",
      },
      // @todo The compiler cannot refuse sizes at which declared parts meet.
      // A relation that keeps the bridge clear of the holes replaces this sum.
      {
        terms: { waist: 0.3, stringSpacing: -3.75 },
        minimum: 0,
        reason: "The bridge stands between the sound holes.",
      },
      {
        terms: { length: 1, frogLength: -3 },
        minimum: 0,
        reason: "The frog is short beside the stick.",
      },
    ],
  );
  return params.kind === "cello"
    ? declareCelloBody(params, draw)
    : declareCelloBow(params, draw);
}
