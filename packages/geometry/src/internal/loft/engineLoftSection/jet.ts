import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionJet } from "../../../geometry/loft/IAutoMovieLoftSectionJet";
import type { IAutoMovieLoftSectionNative } from "../../../geometry/loft/IAutoMovieLoftSectionNative";
import type { Owner } from "./Owner";
import { prepareOwnedSectionJet } from "./prepareOwnedSectionJet";
import { present } from "./present";
import { owner } from "./types/owner";

/**
 * Prepare the second-order section jet reader at a station.
 *
 * Returns `null` for a chain without explicit section sources or a station
 * without an owner.
 */
export function jet(
  chain: IAutoMovieLoftChain,
  station: number,
  admittedBracket?: readonly [number, number],
): IAutoMovieResult<IAutoMovieLoftSectionNative.Reader<IAutoMovieLoftSectionJet> | null, IAutoMovieGeometryError, null> {
  if (!present(chain)) return { success: true, value: null };
  const admitted = owner(chain, station, admittedBracket);
  if (!admitted.success) return admitted;
  const selected: Owner | null = admitted.value;
  if (selected === null) return { success: true, value: null };
  return prepareOwnedSectionJet(selected, station);
}
