import type {
  IAutoMovieBuildingObservationCensus,
  IAutoMovieBuildingUnit,
  IAutoMovieBuiltConnector,
  IAutoMovieBuiltEnvelopeCorner,
  IAutoMovieBuiltEnvelopeFace,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMovieBuiltSpace,
} from "@automovie/interface";

import { connectorStops } from "../built-connector/connectorStops";
import { builtSpaceStatesVolume } from "../built-space-volume/builtSpaceStatesVolume";
import { builtSpaceSubtree } from "../built-space-volume/builtSpaceSubtree";
import { requireBuiltSpace } from "../built-space-volume/requireBuiltSpace";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { envelopeFaceCorners } from "./envelopeFaceCorners";
import { environmentEnvelopeFaces } from "./environmentEnvelopeFaces";

export function environmentBuildingCensus(
  environment: IAutoMovieBuiltEnvironment,
): IAutoMovieBuildingObservationCensus[] {
  const faces: IAutoMovieBuiltEnvelopeFace[] =
    environmentEnvelopeFaces(environment);
  const corners: IAutoMovieBuiltEnvelopeCorner[] =
    envelopeFaceCorners(faces);
  return environment.buildings
    .map(
      (
        building: IAutoMovieBuildingUnit,
      ): IAutoMovieBuildingObservationCensus => {
        const owned: string[] = builtSpaceSubtree(
          environment.spaces,
          requireBuiltSpace(environment, building.space).id,
        );
        const mine: IAutoMovieBuiltEnvelopeFace[] = faces.filter(
          (face: IAutoMovieBuiltEnvelopeFace): boolean =>
            face.building === building.id,
        );
        return {
          building: building.id,
          facades: mine.filter(
            (face: IAutoMovieBuiltEnvelopeFace): boolean =>
              face.aspect === "facade",
          ),
          roofs: mine.filter(
            (face: IAutoMovieBuiltEnvelopeFace): boolean =>
              face.aspect === "roof",
          ),
          undersides: mine.filter(
            (face: IAutoMovieBuiltEnvelopeFace): boolean =>
              face.aspect === "underside",
          ),
          corners: corners.filter(
            (corner: IAutoMovieBuiltEnvelopeCorner): boolean =>
              corner.building === building.id,
          ),
          entrances: environment.openings
            .filter((opening: IAutoMovieBuiltOpening): boolean =>
              mine.some(
                (face: IAutoMovieBuiltEnvelopeFace): boolean =>
                  face.boundary === opening.boundary,
              ),
            )
            .map((opening: IAutoMovieBuiltOpening): string => opening.id)
            .sort(compareCodeUnits),
          spaces: environment.spaces
            .filter(
              (space: IAutoMovieBuiltSpace): boolean =>
                owned.includes(space.id) && builtSpaceStatesVolume(space),
            )
            .map((space: IAutoMovieBuiltSpace): string => space.id)
            .sort(compareCodeUnits),
          connectors: environment.connectors
            .filter((connector: IAutoMovieBuiltConnector): boolean =>
              connectorStops(connector).some((stop: string): boolean =>
                owned.includes(stop),
              ),
            )
            .map((connector: IAutoMovieBuiltConnector): string => connector.id)
            .filter(
              (id: string, index: number, ids: string[]): boolean =>
                ids.indexOf(id) === index,
            )
            .sort(compareCodeUnits),
        };
      },
    )
    .sort(
      (
        left: IAutoMovieBuildingObservationCensus,
        right: IAutoMovieBuildingObservationCensus,
      ): number => compareCodeUnits(left.building, right.building),
    );
}
