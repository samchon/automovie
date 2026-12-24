import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionNative } from "../../../geometry/loft/IAutoMovieLoftSectionNative";
import type { IAutoMovieLoftSectionPhase } from "../../../geometry/loft/IAutoMovieLoftSectionPhase";
import * as AutoMovieGeometryLoftSectionNativeOperations from "../../../operations/AutoMovieGeometryLoftSectionNativeOperations";
import * as AutoMovieGeometryLoftViewReadOperations from "../../../operations/AutoMovieGeometryLoftViewReadOperations";
import { values as boundaryValues } from "../engineLoftSectionBoundary/values";
import { withSectionReading } from "../withSectionReading";
import type { Owner } from "./Owner";
import { phase } from "./phase";
import { present } from "./present";
import { owner } from "./types/owner";

const sectionPoint = AutoMovieGeometryLoftSectionNativeOperations.point;
const viewValues = AutoMovieGeometryLoftViewReadOperations.values;

/**
 * Prepare the point-only (`D0`) section reader at a station.
 *
 * Returns `null` for a chain without explicit section sources or a station
 * without an owner. Delegates `family` and `mixed` spans to `phase` while
 * bypassing derivative evaluation on direct `source` and `native` spans.
 */
export function point(
  chain: IAutoMovieLoftChain,
  station: number,
  bracket?: readonly [number, number],
): IAutoMovieResult<
  IAutoMovieLoftSectionNative.Reader<AutoMovieVector2Tuple> | null,
  IAutoMovieGeometryError,
  null
> {
  if (!present(chain)) return { success: true, value: null };
  const admitted: ReturnType<typeof owner> = owner(chain, station, bracket);
  if (!admitted.success) return admitted;
  const selected: Owner | null = admitted.value;
  if (selected === null) return { success: true, value: null };
  if (selected.kind === "source")
    return withSectionReading(viewValues(selected.data, station), sectionPoint);
  if (selected.kind === "span" && selected.span.kind === "native")
    return withSectionReading(
      boundaryValues(selected.span.law, station),
      sectionPoint,
    );
  const full: ReturnType<typeof phase> = phase(chain, station, bracket);
  if (!full.success) return full;
  if (full.value === null) return { ...full, value: null };
  const readPhase: IAutoMovieLoftSectionNative.Reader<IAutoMovieLoftSectionPhase> =
    full.value;
  return {
    ...full,
    value(
      phi: number,
    ): IAutoMovieResult<AutoMovieVector2Tuple, IAutoMovieGeometryError, null> {
      const at: IAutoMovieResult<
        IAutoMovieLoftSectionPhase,
        IAutoMovieGeometryError,
        null
      > = readPhase(phi);
      return at.success ? { ...at, value: at.value.p } : at;
    },
  };
}
