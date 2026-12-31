import type { IAutoMovieResolvedPieces } from "@automovie/interface";

import type { IContactMotion } from "../mass-movement/IContactMotion";

/**
 * How a contact goes, as an answer keeps it for the next look.
 *
 * It names the law of its frame without the movement that the law was read from.
 */
export interface IKeptMotion extends IAutoMovieResolvedPieces {
  readonly law?: Pick<IContactMotion.ITransport, "frame" | "from" | "turns" | "tolerance">;
}
