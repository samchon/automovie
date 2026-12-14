import type { IAutoMovieBuiltEnvironment } from "@automovie/interface";
import { AutoMovieCoreBuiltEnvironment } from "../../../architecture/AutoMovieCoreBuiltEnvironment";

/** The world Y of one carriage of the lift, at one named state. */
export function builtConnectorOperationTestCarAt(
  environment: IAutoMovieBuiltEnvironment,
  carriage: string,
  state?: string,
): number {
  return AutoMovieCoreBuiltEnvironment.connectorCarriagePlacements(
    environment,
    "lift",
    state,
  ).find((placement) => placement.carriage === carriage)!.position.y;
}
