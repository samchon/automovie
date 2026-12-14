import {
  IAutoMovieBuildingUnit,
  IAutoMovieBuiltSpace,
  IAutoMovieCompiledInstanceSet,
  IAutoMovieModel,
  IAutoMovieSubjectArtifact,
  IAutoMovieSubjectDescription,
} from "@automovie/interface";

import { address } from "../subject-description/address";
import { createPartIndex } from "../subject-description/createPartIndex";
import type { IRevision } from "./IRevision";
import { describeAll } from "./describeAll";

export function indexRevision(artifact: IAutoMovieSubjectArtifact): IRevision {
  const models: Map<string, IAutoMovieModel> = new Map();
  const records: Map<string, IAutoMovieBuildingUnit | IAutoMovieBuiltSpace> =
    new Map();
  for (const model of artifact.compiled.models) models.set(model.id, model);
  for (const environment of artifact.compiled.builtEnvironments ?? []) {
    for (const model of environment.models) models.set(model.id, model);
    for (const space of environment.spaces)
      records.set(address("space", environment.id, space.id), space);
    for (const building of environment.buildings)
      records.set(
        address("building", environment.id, building.id),
        building,
      );
  }
  return {
    artifact,
    inventory: new Map(
      describeAll(artifact).map(
        (
          description: IAutoMovieSubjectDescription,
        ): [string, IAutoMovieSubjectDescription] => [
          description.id,
          description,
        ],
      ),
    ),
    models,
    partOf: createPartIndex(models),
    sets: new Map(
      artifact.compiled.instanceSets.map(
        (
          set: IAutoMovieCompiledInstanceSet,
        ): [string, IAutoMovieCompiledInstanceSet] => [
          address("instance-set", set.id),
          set,
        ],
      ),
    ),
    records,
    usage: null,
  };
}
