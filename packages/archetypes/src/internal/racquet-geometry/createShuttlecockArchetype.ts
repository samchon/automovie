import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShuttlecock } from "../../models/sport/ball/AutoMovieArchetypeShuttlecock";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { takeStatedSizes } from "../authored-measures/takeStatedSizes";
import { withReference } from "../authored-measures/withReference";
import { SHUTTLECOCK_BANDS } from "./SHUTTLECOCK_BANDS";
import { SHUTTLECOCK_UNITS } from "./SHUTTLECOCK_UNITS";
import { declareShuttlecock } from "./declareShuttlecock";

type Dimension = AutoMovieArchetypeShuttlecock.Dimension;

/**
 * Sizes that BWF's laws leave open follow the published ones until the author
 * states them. The shares of the cork are authored. The skirt's share of the
 * mass is that of a shuttlecock "made up of a cork (3 g) and a feather skirt
 * (2 g)", https://orbi.uliege.be/bitstream/2268/173879/1/1-s2.0-S187770581201644X-main.pdf.
 */
const LAWS: Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IArithmetic<Dimension>>>> = {
  corkHeight: scaled(1, quantity<Dimension>("corkDiameter")),
  quillCircle: scaled(0.8, quantity<Dimension>("corkDiameter")),
  seatDepth: scaled(0.2, quantity<Dimension>("corkDiameter")),
  skirtMass: scaled(0.4, quantity<Dimension>("mass")),
};

/** Declare a feathered badminton shuttlecock. */
export function createShuttlecockArchetype(
  params: AutoMovieArchetypeShuttlecock.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeShuttlecock.Affordance,
  AutoMovieArchetypeShuttlecock.Dimension
> {
  return declareShuttlecock(params, withReference<Dimension>(takeStatedSizes<Dimension>({
    family: "shuttlecock",
    units: SHUTTLECOCK_UNITS,
    seed,
    fixed: params,
    bands: SHUTTLECOCK_BANDS,
    limits: {
      rootWidth: {
        minimum: 0, maximum: "corkDiameter", open: "minimum", unit: "m", required: true,
        source: "Measure the quill across its embedded base.",
      },
      vaneThickness: {
        minimum: 0, maximum: "rootWidth", open: "minimum", unit: "m", required: true,
        source: "Measure the feather sheet thickness.",
      },
      vaneTipWidth: {
        minimum: 0, maximum: "skirtDiameter", open: "minimum", unit: "m", required: true,
        source: "Measure the tip chord of one vane.",
      },
      ...statedLimits<Dimension>(params, SHUTTLECOCK_UNITS, {
        corkHeight: "The cork has a height.",
        quillCircle: "The quills stand on a circle in the cork's top.",
        seatDepth: "The quills are set into the cork.",
        skirtMass: "The feathers have a mass.",
      }),
    },
    laws: openLaws<Dimension>(params, LAWS),
    constraints: [
      { terms: { corkHeight: 2, corkDiameter: -1 }, minimum: 0, reason: "The cork is at least as tall as its round nose." },
      { terms: { quillCircle: 1, rootWidth: 1, corkDiameter: -1 }, maximum: 0, reason: "The quills stand within the cork's top." },
      { terms: { seatDepth: 1, corkHeight: -1 }, maximum: 0, reason: "The quills end inside the cork." },
      { terms: { vaneLength: 1, featherLength: -1 }, maximum: 0, reason: "The barbs begin above the cork." },
      { terms: { skirtMass: 1, mass: -1 }, maximum: 0, reason: "The skirt weighs no more than the whole shuttlecock." },
    ],
  }), { vaneLength: 0.038 }));
}
