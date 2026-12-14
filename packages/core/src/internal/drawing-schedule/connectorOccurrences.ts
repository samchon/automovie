import type {
  IAutoMovieBuiltConnector,
  IAutoMovieBuiltEnvironment,
  IAutoMovieConnectorSection,
} from "@automovie/interface";

import { drawingRange } from "../drawing-projection/drawingRange";
import { roundDrawingScalar } from "../drawing-rounding/roundDrawingScalar";
import type { IOccurrence } from "./IOccurrence";
import { connectorPlace } from "./connectorPlace";

/*
 * Use the admitted constant width/clearHeight pair when present, otherwise
 * minimum sampled section values, rounded onto the drawing grid. This
 * declared-section reading is a nominal size, not a traversal or clearance
 * solve.
 *
 * Scan each connector and its stated sections once, borrowing the design and
 * returning fresh occurrence/place records without a persistent index.
 */
export function connectorOccurrences(
  environment: IAutoMovieBuiltEnvironment,
): IOccurrence[] {
  return environment.connectors.map(
    (connector: IAutoMovieBuiltConnector): IOccurrence => {
      // Validation refuses a connector stating neither the constant pair nor
      // the sampled sections, so one of the two is always present.
      const constant: boolean =
        connector.width !== undefined && connector.clearHeight !== undefined;
      return {
        id: connector.id,
        kind: connector.kind,
        model: null,
        width: roundDrawingScalar(
          constant
            ? connector.width!
            : drawingRange(
                connector.sections!.map(
                  (section: IAutoMovieConnectorSection): number =>
                    section.width,
                ),
              ).min,
        ),
        height: roundDrawingScalar(
          constant
            ? connector.clearHeight!
            : drawingRange(
                connector.sections!.map(
                  (section: IAutoMovieConnectorSection): number =>
                    section.clearHeight,
                ),
              ).min,
        ),
        basis: "profile",
        place: connectorPlace(environment, connector),
      };
    },
  );
}
