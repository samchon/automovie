import type {
  IAutoMovieBuiltConnector,
  IAutoMovieConnectorState,
} from "@automovie/interface";

import { currentDrive } from "./currentDrive";

/**
 * May the run be travelled from one stop to another? A current state driven
 * `forward` runs only toward later stops and one driven `reverse` only toward
 * earlier ones; otherwise a one-way run goes forward and a two-way run either
 * way.
 */
export function permits(
  connector: IAutoMovieBuiltConnector,
  from: number,
  to: number,
): boolean {
  const forward: boolean = to > from;
  const drive: IAutoMovieConnectorState["drive"] | null =
    currentDrive(connector);
  if (drive === "forward") return forward;
  if (drive === "reverse") return !forward;
  return forward || connector.bidirectional;
}
