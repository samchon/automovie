import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { waistUnderBout } from "../stringed-instruments/waistUnderBout";
import { waistUnderLowerBout } from "../stringed-instruments/waistUnderLowerBout";
import { CELLO_BOW_BUILD } from "./CELLO_BOW_BUILD";
import { CELLO_BUILD } from "./CELLO_BUILD";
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
  const { outline, soundHole, bridge, strings } = {
    ...CELLO_BUILD,
    ...(params.kind === "cello" ? params.build : undefined),
  };
  const { screw, winding, head } = {
    ...CELLO_BOW_BUILD,
    ...(params.kind === "bow" ? params.build : undefined),
  };
  const draw = authoredKindDraw<Dimension, AutoMovieArchetypeCello.Kind>(
    "cello",
    CELLO_UNITS,
    KINDS,
    params.kind,
    params,
    seed,
    params.kind === "cello" ? [
      {
        terms: waistUnderBout(outline),
        minimum: 0,
        reason: "The waist is narrower than the upper bout.",
      },
      {
        terms: waistUnderLowerBout(outline),
        minimum: 0,
        reason: "The waist is narrower than the lower bout.",
      },
      {
        // At the nut, where they lie closest.
        terms: {
          neckWidth: 1,
          stringSpacing: difference<never>(scaled<never>(-3, strings.nut), strings.thick),
        },
        minimum: 0,
        reason: "Four strings fit over the neck.",
      },
      {
        terms: {
          waist: difference<never>(soundHole.across, scaled<never>(0.5, soundHole.width)),
          stringSpacing: scaled<never>(-0.5, bridge[0]!.wide),
        },
        minimum: 0,
        reason: "The bridge stands between the sound holes.",
      },
    ] : [
      {
        terms: {
          length: 1,
          frogLength: difference<never>(difference<never>(-1, screw.length), winding.length),
          stickDiameter: scaled<never>(-1, head),
        },
        minimum: 0,
        reason: "The winding ahead of the frog ends before the tip's head.",
      },
    ],
  );
  return params.kind === "cello"
    ? declareCelloBody(params, draw)
    : declareCelloBow(params, draw);
}
