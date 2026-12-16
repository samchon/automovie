import type { IHumanTrunkAxis } from "./IHumanTrunkAxis";
import type { IHumanTrunkLengthDeltas } from "./IHumanTrunkLengthDeltas";

/**
 * Compare consecutive projected spans in millimetres. Subtract the two
 * spans before rounding any output so identical measurements cancel exactly.
 */
export function measureHumanTrunkLengthDeltas(
  axis: IHumanTrunkAxis,
  reference: Omit<IHumanTrunkAxis, "tangent">,
): IHumanTrunkLengthDeltas {
  return {
    shift: axis.hipStationMm - reference.hipStationMm,
    trunk:
      axis.suprasternaleStationMm - axis.hipStationMm -
      (reference.suprasternaleStationMm - reference.hipStationMm),
    neck:
      axis.bitragionStationMm - axis.suprasternaleStationMm -
      (reference.bitragionStationMm - reference.suprasternaleStationMm),
    head:
      axis.endStationMm - axis.bitragionStationMm -
      (reference.endStationMm - reference.bitragionStationMm),
  };
}
