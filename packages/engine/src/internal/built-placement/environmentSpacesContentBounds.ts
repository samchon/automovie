import type {
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltSpace,
  IAutoMovieSubjectBox,
} from "@automovie/interface";

import { AutoMovieEngineFraming } from "../../film/AutoMovieEngineFraming";
import {
  environmentWorldMatrices,
} from "../built-operation/environmentWorldMatrices";
import { requireBuiltSpace } from "../built-space-volume/requireBuiltSpace";
import { instanceSetPlacementBounds } from "./instanceSetPlacementBounds";
import { preparePlacedPartBoxes } from "./preparePlacedPartBoxes";

export function environmentSpacesContentBounds(
  environment: IAutoMovieBuiltEnvironment,
  spaceIds: readonly string[],
): ReadonlyMap<string, IAutoMovieSubjectBox | null> {
  const spaces = new Map<string, IAutoMovieBuiltSpace>();
  for (const space of environment.spaces)
    if (!spaces.has(space.id)) spaces.set(space.id, space);
  const boxes = new Map<string, IAutoMovieSubjectBox[]>();
  for (const id of spaceIds) {
    if (!spaces.has(id)) requireBuiltSpace(environment, id);
    boxes.set(id, []);
  }
  const targets = new Map<string, IAutoMovieSubjectBox[][]>();
  for (const id of spaces.keys()) {
    const visited = new Set<string>();
    const buckets: IAutoMovieSubjectBox[][] = [];
    for (let current: string | null = id; current !== null && !visited.has(current); ) {
      visited.add(current);
      const bucket = boxes.get(current);
      if (bucket !== undefined) buckets.push(bucket);
      current = spaces.get(current)?.parent ?? null;
    }
    if (buckets.length !== 0) targets.set(id, buckets);
  }
  const used = environment.elements.flatMap(
    (element: IAutoMovieBuiltElement, place: number): number[] =>
      element.model !== null && element.space !== null && targets.has(element.space)
        ? [place]
        : [],
  );
  if (used.length > 0) {
    const matrices: number[][] = environmentWorldMatrices(environment);
    const modelIds = new Set(
      used.map((place) => environment.elements[place]!.model!),
    );
    const models = new Map<string, ReturnType<typeof preparePlacedPartBoxes>>();
    for (const model of environment.models)
      if (modelIds.has(model.id) && !models.has(model.id))
        models.set(model.id, preparePlacedPartBoxes(model));
    const origin = preparePlacedPartBoxes(undefined);
    for (const place of used) {
      const element = environment.elements[place]!;
      const own = (models.get(element.model!) ?? origin)(matrices[place]!);
      for (const bucket of targets.get(element.space!)!)
        for (const box of own) bucket.push(box);
    }
  }
  for (const population of environment.populations ?? []) {
    const buckets = targets.get(population.space);
    if (buckets === undefined) continue;
    const box = instanceSetPlacementBounds(
      population.set,
      population.prototypeBounds,
    );
    for (const bucket of buckets) bucket.push(box);
  }
  const result = new Map<string, IAutoMovieSubjectBox | null>();
  for (const [space, contents] of boxes)
    result.set(space, AutoMovieEngineFraming.unionSubjectBoxes(contents));
  return result;
}
