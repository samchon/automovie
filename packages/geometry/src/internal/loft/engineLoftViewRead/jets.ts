import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";
import type { IAutoMovieLoftViewSource } from "../../../geometry/loft/IAutoMovieLoftViewSource";
import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";
import type { IAutoMovieViewSectionField } from "../../../geometry/loft/IAutoMovieViewSectionField";
import { AutoMovieGeometryViewSection } from "../../../geometry/surface/AutoMovieGeometryViewSection";
import type { IOutlineStation } from "../../curve/engineViewOutlineRead/IOutlineStation";
import { readOutlineStation } from "../../curve/engineViewOutlineRead/readOutlineStation";
import { sameParameter } from "../../curve/engineViewParameter/sameParameter";
import type { CapReading } from "./CapReading";
import { blend } from "./blend";
import { jet } from "./jet";
import { sampleLoftViewSource } from "./sampleLoftViewSource";

/** Read a view source's second-order station jets. */
export function jets(
  source: IAutoMovieLoftViewSource.ISource,
  station: number,
): IAutoMovieResult<IAutoMovieLoftViewRead.IJets, IAutoMovieGeometryError, null> {
  type StationJet = IAutoMovieViewSectionField.IStationJet;
  // A ring can alternate between two station maps through every split point.
  // Retain both here. Each outline still owns its spline and ends.
  let mapped: IOutlineStation | null = null;
  let alternate: IOutlineStation | null = null;
  function matches(
    reading: IOutlineStation | null,
    parameter: IAutoMovieViewOutline.IOutline["parameter"],
  ): boolean {
    return reading !== null && (reading.parameter === parameter ||
      (parameter !== undefined && sameParameter(parameter, reading.parameter)));
  }
  function read(
    outline: IAutoMovieViewOutline.IOutline,
    s: number,
    label: (index: number) => string,
    index: number,
  ): ReturnType<typeof jet> {
    const parameter: IAutoMovieViewOutline.IOutline["parameter"] = outline.parameter;
    if (!matches(mapped, parameter)) {
      const next: IOutlineStation | null = matches(alternate, parameter)
        ? alternate
        : readOutlineStation(parameter, s);
      alternate = mapped;
      mapped = next;
    }
    return jet(outline, s, label, index, mapped);
  }
  return sampleLoftViewSource<StationJet>(
    source,
    station,
    read,
    (sample: StationJet, sign: number): StationJet => [
      sign * sample[0],
      sign * sample[1],
      sign * sample[2],
    ],
    (first: StationJet, second: StationJet): StationJet => [
      first[0] + second[0],
      first[1] + second[1],
      first[2] + second[2],
    ],
    (sample: StationJet, w: CapReading): StationJet => {
      const difference: number = AutoMovieGeometryViewSection.ELLIPSE - sample[0];
      return [
        blend(sample[0], w),
        w.complement * sample[1] + w.jet[1] * difference,
        w.complement * sample[2] - 2 * w.jet[1] * sample[1] + w.jet[2] * difference,
      ];
    },
  );
}
