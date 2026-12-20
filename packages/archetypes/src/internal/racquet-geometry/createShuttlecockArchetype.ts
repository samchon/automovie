import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeShuttlecock } from "../../models/sport/ball/AutoMovieArchetypeShuttlecock";
import { SHUTTLECOCK_BANDS } from "./SHUTTLECOCK_BANDS";
import { SHUTTLECOCK_UNITS } from "./SHUTTLECOCK_UNITS";
import { declareShuttlecock } from "./declareShuttlecock";

/** Declare a feathered badminton shuttlecock. */
export function createShuttlecockArchetype(
  params: AutoMovieArchetypeShuttlecock.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeShuttlecock.Affordance,
  AutoMovieArchetypeShuttlecock.Dimension
> {
  return declareShuttlecock(params, {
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
    },
    laws: {
      vaneTipHalfChord: { operator: "*", left: 0.5, right: { dimension: "vaneTipWidth" } },
    },
  });
}
