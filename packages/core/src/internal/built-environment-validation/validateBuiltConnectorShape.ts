import type {
  IAutoMovieBuiltConnector,
  IAutoMovieBuiltEnvironment,
  IAutoMovieConnectorGeometry,
  IAutoMovieQuaternion,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { connectorGeometry } from "../built-connector/connectorGeometry";
import { FILM_REFINEMENT } from "../film-tolerance/FILM_REFINEMENT";
import { length } from "../vectors/vector3/length";
import { subtract } from "../vectors/vector3/subtract";
import { ROUTE_EPSILON } from "./ROUTE_EPSILON";
import { SLOPE_TOLERANCE } from "./SLOPE_TOLERANCE";
import { validateSections } from "./validateSections";

export function validateBuiltConnectorShape(
  environment: IAutoMovieBuiltEnvironment,
  connector: IAutoMovieBuiltConnector,
  path: string,
  measured: boolean,
  collector: IAutoMovieViolationAppendSink.IPlacementItems,
): void {
  // A route with any length can be measured even with a repeated station,
  // which is reported here; only a route of one repeated point has none.
  let measurable: boolean = false;
  if (connector.route.length >= 2)
    for (let index: number = 0; index + 1 < connector.route.length; ++index)
      if (
        length(
          subtract(
            connector.route[index + 1]!,
            connector.route[index]!,
          ),
        ) <= ROUTE_EPSILON
      )
        collector.push(
          "range",
          `${path}.route[${index + 1}]`,
          "consecutive connector route stations must be distinct",
          connector.route[index + 1],
        );
      else measurable = measured;
  if (connector.orientations !== undefined) {
    if (connector.orientations.length !== connector.route.length)
      collector.push(
        "type",
        `${path}.orientations`,
        `a connector states ${connector.orientations.length} station facings for ${connector.route.length} route points`,
        connector.orientations.length,
      );
    connector.orientations.forEach(
      (rotation: IAutoMovieQuaternion, index: number): void =>
        collector.unitQuaternion(
          `${path}.orientations[${index}]`,
          rotation,
          "connector station facing",
        ),
    );
  }

  const scalar: boolean =
    connector.width !== undefined || connector.clearHeight !== undefined;
  if (connector.sections !== undefined && scalar)
    collector.push(
      "type",
      `${path}.sections`,
      "a connector states a constant width and clear height or a varying section, never both",
      connector.sections.length,
    );
  else if (connector.sections === undefined && !scalar)
    collector.push(
      "range",
      `${path}.width`,
      "a connector must state a constant width and clear height, or a varying section",
      null,
    );
  else if (scalar) {
    collector.positive(`${path}.width`, connector.width, "connector width");
    collector.positive(
      `${path}.clearHeight`,
      connector.clearHeight,
      "connector clear height",
    );
  } else validateSections(connector.sections!, `${path}.sections`, collector);

  const metrics: IAutoMovieConnectorGeometry | null = measurable
    ? connectorGeometry(environment, connector.id)
    : null;
  if (connector.slope !== undefined) {
    if (connector.slope < 0 || connector.slope > Math.PI / 2)
      collector.push(
        "range",
        `${path}.slope`,
        `connector slope must be within [0, PI / 2], but was ${connector.slope}`,
        connector.slope,
      );
    else if (
      metrics !== null &&
      Math.abs(connector.slope - metrics.slope) > SLOPE_TOLERANCE
    )
      collector.push(
        "range",
        `${path}.slope`,
        `connector states a slope of ${connector.slope} radians, but its own route rises at ${metrics.slope}`,
        connector.slope,
      );
  }
  if (connector.steps === undefined) return;
  const steps: NonNullable<IAutoMovieBuiltConnector["steps"]> = connector.steps;
  const before: number = collector.items.length;
  if (steps.count < 1)
    collector.push(
      "range",
      `${path}.steps.count`,
      `a stepped connector needs a safe integer step count >= 1, but had ${steps.count}`,
      steps.count,
    );
  collector.positive(`${path}.steps.rise`, steps.rise, "step rise");
  collector.positive(`${path}.steps.run`, steps.run, "step run");
  if (collector.items.length !== before || metrics === null) return;
  // A stated flight and its route agree to the film's position resolution.
  if (
    Math.abs(steps.count * steps.rise - Math.abs(metrics.rise)) > FILM_REFINEMENT
  )
    collector.push(
      "range",
      `${path}.steps.rise`,
      `${steps.count} steps of ${steps.rise} m climb ${steps.count * steps.rise} m, but the route climbs ${Math.abs(metrics.rise)} m`,
      steps.rise,
    );
  if (Math.abs(steps.count * steps.run - metrics.run) > FILM_REFINEMENT)
    collector.push(
      "range",
      `${path}.steps.run`,
      `${steps.count} steps of ${steps.run} m run ${steps.count * steps.run} m, but the route runs ${metrics.run} m`,
      steps.run,
    );
}
