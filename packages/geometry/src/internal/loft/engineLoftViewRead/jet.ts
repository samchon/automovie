import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";
import type { IAutoMovieViewSectionField } from "../../../geometry/loft/IAutoMovieViewSectionField";
import type { IOutlineStation } from "../../curve/engineViewOutlineRead/IOutlineStation";
import { applyOutlineStation } from "../../curve/engineViewOutlineRead/applyOutlineStation";
import { readOutlinePolynomial } from "../../curve/engineViewOutlineRead/readOutlinePolynomial";
import { readOutlineStation } from "../../curve/engineViewOutlineRead/readOutlineStation";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";

/** Read an outline's required second-order station jet, never inferred. */
export function jet(
  outline: IAutoMovieViewOutline.IOutline,
  station: number,
  label: (index: number) => string,
  index: number,
  mapped: IOutlineStation | null = readOutlineStation(
    outline.parameter,
    station,
  ),
): IAutoMovieResult<IAutoMovieViewSectionField.IStationJet, IAutoMovieGeometryError, null> {
  if (mapped === null)
    return refuseGeometry("measurement", `${label(index)}: station ${station} overflows inside the source parameter domain`);
  const pole: boolean = station === outline.ends.bottom ||
    station === outline.ends.top;
  if (!pole && mapped.change !== null) {
    const sample: [number, number, number] = readOutlinePolynomial(
      outline,
      mapped.x,
      mapped,
    );
    if (applyOutlineStation(sample, mapped))
      return { success: true, value: sample };
  }
  const status: IAutoMovieViewOutline.IReading["stationJetStatus"] =
    pole
      ? "singular-pole"
      : mapped.change === null
        ? "singular-parameter"
        : "overflowed";
  return refuseGeometry(
    "measurement",
    `${label(index)}: physical source2 is unavailable (${status}).`,
    { path: "$input.station", value: station },
  );
}
