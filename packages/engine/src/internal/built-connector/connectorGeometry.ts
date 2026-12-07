import type {
  IAutoMovieBuiltConnector,
  IAutoMovieBuiltEnvironment,
  IAutoMovieConnectorGeometry,
  IAutoMovieConnectorLanding,
  IAutoMovieConnectorLandingAt,
  IAutoMovieConnectorStation,
  IAutoMovieVector3,
} from "@automovie/interface";
import { length } from "../vectors/vector3/length";
import { subtract } from "../vectors/vector3/subtract";
import { requireConnector } from "./requireConnector";
import { routePointAt } from "./routePointAt";

export function connectorGeometry(
  environment: IAutoMovieBuiltEnvironment,
  connectorId: string,
): IAutoMovieConnectorGeometry {
  const connector: IAutoMovieBuiltConnector = requireConnector(
    environment,
    connectorId,
  );
  const route: readonly IAutoMovieVector3[] = connector.route;
  const cumulative: number[] = [0];
  let run: number = 0;
  for (let index: number = 0; index + 1 < route.length; ++index) {
    const delta: IAutoMovieVector3 = subtract(
      route[index + 1]!,
      route[index]!,
    );
    run += Math.hypot(delta.x, delta.z);
    cumulative.push(
      cumulative[index]! + length(delta),
    );
  }
  const total: number = cumulative[cumulative.length - 1]!;
  if (route.length < 2 || total === 0)
    throw new Error(
      `connector "${connectorId}" of built environment "${environment.id}" has no measurable route`,
    );
  const rise: number = route[route.length - 1]!.y - route[0]!.y;
  return {
    rise,
    run,
    length: total,
    slope: Math.atan2(Math.abs(rise), run),
    stations: route.map(
      (
        position: IAutoMovieVector3,
        index: number,
      ): IAutoMovieConnectorStation => ({
        position,
        rotation: connector.orientations?.[index] ?? null,
        at: cumulative[index]! / total,
      }),
    ),
    landings: (connector.landings ?? []).map(
      (landing: IAutoMovieConnectorLanding): IAutoMovieConnectorLandingAt => ({
        space: landing.space,
        at: landing.at,
        position: routePointAt(route, cumulative, landing.at * total),
      }),
    ),
  };
}
