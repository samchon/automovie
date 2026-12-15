import type {
  IAutoMovieHumanHeadNeckCurves,
  IAutoMovieHumanSourceDefinition,
  IAutoMovieHumanTrunkConnection,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanTrunkConnectionApply } from "../../internal/trunk/trunk-connection/humanTrunkConnectionApply";
import { humanTrunkConnectionCaptureOriginal } from "../../internal/trunk/trunk-connection/humanTrunkConnectionCaptureOriginal";
import { humanTrunkConnectionNormal } from "../../internal/trunk/trunk-connection/humanTrunkConnectionNormal";

/**
 * Transfer the canonical regular neck family into the trunk's original sources,
 * before either loft or tree publication.
 */
export namespace AutoMovieHumanTrunkConnection {
  /**
   * Direct normal-cylinder boundary, including the valid zero-height plane
   * case; no lower radius or interval is invented.
   */
  export function normal(
    definition: IAutoMovieHumanHeadNeckCurves.IDefinition,
  ): IAutoMovieHumanTrunkConnection.IDefinition {
    return humanTrunkConnectionNormal(definition);
  }

  /**
   * Read the complete original regular family and its actual frame2 before
   * constructing either adjoining loft.
   */
  export function captureOriginal(
    part: IAutoMovieViewPart,
    station: number,
  ): IAutoMovieHumanTrunkConnection.IConnection {
    return humanTrunkConnectionCaptureOriginal(part, station);
  }

  /**
   * Replace the named neck boundary only after preparing the unchanged old
   * sources. Copying all old parameter jets preserves their lower polynomial
   * spans; only spans incident to this boundary receive new conditions. Native
   * quarter fullness and actual axis origin remain independent owners.
   */
  export function apply(
    definition: IAutoMovieHumanSourceDefinition,
    connection: IAutoMovieHumanTrunkConnection.IDefinition,
  ): IAutoMovieHumanSourceDefinition {
    return humanTrunkConnectionApply(definition, connection);
  }
}
