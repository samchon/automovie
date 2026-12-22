import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeRack } from "../../models/gym/AutoMovieArchetypeRack";
import { RACK_BANDS } from "./RACK_BANDS";
import { RACK_RESTS } from "./RACK_RESTS";
import { RACK_UNITS } from "./RACK_UNITS";
import { declareRack } from "./declareRack";

/** Declare a squat rack. */
export function createRack(
  params: AutoMovieArchetypeRack.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRack.Affordance,
  AutoMovieArchetypeRack.Dimension
> {
  const length = {
    unit: "m", minimum: 0, maximum: null, open: "minimum", required: true,
    source: "Measured rack and bar dimensions.",
  } as const;
  return declareRack({
    family: "rack", units: RACK_UNITS, seed,
    fixed: params,
    choices: { kind: { value: params.kind ?? "squat", options: { squat: { bands: RACK_BANDS.squat } } } },
    limits: {
      height: { ...length, minimum: RACK_RESTS.highest, open: undefined, source: "The posts carry the highest pin." },
      width: { ...length, minimum: "post" }, post: length,
      hook: { ...length, minimum: "barDiameter", open: undefined },
      lip: length, barDiameter: length,
      mass: { ...length, unit: "kg", source: "Weighed rack." },
    },
    laws: {
      rest: { operator: "+", left: RACK_RESTS.lowest, right: { operator: "*", left: { dimension: "pitch" }, right: { dimension: "pin" } } },
    },
    constraints: [
      { terms: { lip: 1, barDiameter: 0.5 }, maximum: RACK_RESTS.lowest, reason: "The hook must clear the floor even on the lowest pin." },
    ],
  }, params);
}
