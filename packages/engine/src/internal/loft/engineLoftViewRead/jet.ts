import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import type {
  IAutoMovieViewOutline,
  IAutoMovieViewSectionField,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { at } from "../../curve/engineViewOutlineRead/at";

/** Read an outline's required second-order station jet, never inferred. */
export function jet(
  outline: IAutoMovieViewOutline.IOutline,
  station: number,
  name: string,
): IAutoMovieViewSectionField.IStationJet {
  const result: IAutoMovieGeometryError.IResult<IAutoMovieViewOutline.IReading> = at(
    outline,
    station,
  );
  if (!result.success) throw new Error(`${name}: ${readGeometryFailureReason(result)}`);
  if (result.value === null) throw new Error(`${name}: The outline has no jet.`);
  const reading: IAutoMovieViewOutline.IReading = result.value;
  if (reading.stationJet === null)
    throw new Error(
      `${name}: physical source2 is unavailable (${reading.stationJetStatus}).`,
    );
  return [reading.value, reading.stationJet[0], reading.stationJet[1]];
}
