import type {
  IAutoMovieLoftSectionConnectSpanMixed,
  IAutoMovieLoftSectionPhase,
} from "@automovie/interface";

import { values as boundaryValues } from "../engineLoftSectionBoundary/values";
import { phase } from "../engineLoftSectionNative/phase";
import { values as viewValues } from "../engineLoftViewRead/values";
import { admitted } from "./admitted";

/**
 * Read a mixed span's native law at a station.
 *
 * It is the scalar bridge or the view source it names.
 */
export function nativePhase(
  span: IAutoMovieLoftSectionConnectSpanMixed,
  station: number,
): (phi: number) => IAutoMovieLoftSectionPhase {
  return phase(
    admitted(
      span.native.kind === "view"
        ? viewValues(span.native, station)
        : boundaryValues(span.native, station),
    ),
  );
}
