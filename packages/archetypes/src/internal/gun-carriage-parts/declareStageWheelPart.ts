import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStageCarriage } from "../../models/weapons/AutoMovieArchetypeStageCarriage";
import { MEASURE } from "../authored-measures/MEASURE";
import { FIELD_GUN_CARRIAGE } from "../firearm-geometry/FIELD_GUN_CARRIAGE";
import { FIELD_GUN_SHARES } from "../firearm-geometry/FIELD_GUN_SHARES";
import { declareCarriageWheel } from "./declareCarriageWheel";

const { times } = MEASURE;

/** A wheel of its author's sizes in the shares of a field gun's. */
export function declareStageWheelPart(
  params: AutoMovieArchetypeStageCarriage.IWheelParams,
): IAutoMoviePartAssembly {
  const { radius, boreRadius: bore, width } = params;
  const { nave, naveLength, spoke } = FIELD_GUN_SHARES;
  return declareCarriageWheel(
    {
      radius,
      bore,
      width,
      nave: params.naveRadius ?? times(nave, bore),
      naveLength: params.naveLength ?? times(naveLength, width),
      spoke: params.spokeRadius ?? times(spoke, width),
      spokes: params.spokes ?? FIELD_GUN_CARRIAGE.spokes,
    },
    params.kg,
  );
}
