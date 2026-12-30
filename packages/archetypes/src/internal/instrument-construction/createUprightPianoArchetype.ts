import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeUprightPiano } from "../../models/music/AutoMovieArchetypeUprightPiano";
import { dressModel } from "../detail-forms/dressModel";
import { UPRIGHT_PIANO_BUILD } from "../keyboard-mechanisms/UPRIGHT_PIANO_BUILD";
import { UPRIGHT_PIANO_DRESS } from "../keyboard-mechanisms/UPRIGHT_PIANO_DRESS";
import { declareUprightPiano } from "../keyboard-mechanisms/declareUprightPiano";
import { INSTRUMENT_BUILD_UNITS } from "./INSTRUMENT_BUILD_UNITS";
import { INSTRUMENT_OPTIONS } from "./INSTRUMENT_OPTIONS";
import type { InstrumentDimension } from "./InstrumentDimension";

/** An upright piano with articulating keys, fallboard, lid and pedals. */
export function createUprightPianoArchetype(
  { detail, ...params }: AutoMovieArchetypeUprightPiano.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeUprightPiano.Affordance,
  InstrumentDimension
> {
  const model = declareUprightPiano(params, {
    family: "instrument",
    units: INSTRUMENT_BUILD_UNITS,
    seed,
    fixed: { ...params, keys: params.build?.keys ?? UPRIGHT_PIANO_BUILD.keys },
    choices: { kind: { value: "uprightPiano", options: INSTRUMENT_OPTIONS } },
  });
  model.parts = model.parts.map((part) => ({ roughness: 0.8, ...part }));
  return dressModel(model, detail, UPRIGHT_PIANO_DRESS);
}
