import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionJet } from "../../../geometry/loft/IAutoMovieLoftSectionJet";
import type { IAutoMovieLoftSectionNative } from "../../../geometry/loft/IAutoMovieLoftSectionNative";
import * as AutoMovieGeometryLoftSectionBoundaryOperations from "../../../operations/AutoMovieGeometryLoftSectionBoundaryOperations";
import * as AutoMovieGeometryLoftViewReadOperations from "../../../operations/AutoMovieGeometryLoftViewReadOperations";
import type { ISectionJet1 } from "../engineLoftSectionNative/ISectionJet1";
import { jet1 as sectionJet1 } from "../engineLoftSectionNative/jet1";
import { withSectionReading } from "../withSectionReading";
import type { Owner } from "./Owner";
import { prepareOwnedSectionJet } from "./prepareOwnedSectionJet";
import { present } from "./present";
import { owner } from "./types/owner";

const read = AutoMovieGeometryLoftSectionBoundaryOperations.read;
const jets = AutoMovieGeometryLoftViewReadOperations.jets;

/**
 * Prepare the first-order (`D1`) section jet reader at a station.
 *
 * Returns `null` for a chain without explicit section sources or a station
 * without an owner. Delegates `family` and `mixed` spans to the full jet reader while using
 * scalar `sectionJet1` on direct `source` and `native` spans.
 */
export function jet1(
  chain: IAutoMovieLoftChain,
  station: number,
  admittedBracket?: readonly [number, number],
): IAutoMovieResult<
  IAutoMovieLoftSectionNative.Reader<ISectionJet1> | null,
  IAutoMovieGeometryError,
  null
> {
  if (!present(chain)) return { success: true, value: null };
  const admitted: ReturnType<typeof owner> = owner(
    chain,
    station,
    admittedBracket,
  );
  if (!admitted.success) return admitted;
  const selected: Owner | null = admitted.value;
  if (selected === null) return { success: true, value: null };
  if (selected.kind === "source")
    return withSectionReading(jets(selected.data, station), sectionJet1);
  if (selected.kind === "span" && selected.span.kind === "native")
    return withSectionReading(read(selected.span.law, station), sectionJet1);
  const full = prepareOwnedSectionJet(selected, station);
  if (!full.success) return full;
  const readFull: IAutoMovieLoftSectionNative.Reader<IAutoMovieLoftSectionJet> =
    full.value;
  return {
    ...full,
    value(
      phi: number,
    ): IAutoMovieResult<ISectionJet1, IAutoMovieGeometryError, null> {
      const at: IAutoMovieResult<
        IAutoMovieLoftSectionJet,
        IAutoMovieGeometryError,
        null
      > = readFull(phi);
      return at.success
        ? {
            ...at,
            value: { p: at.value.p, s: at.value.s, t: at.value.t },
          }
        : at;
    },
  };
}
