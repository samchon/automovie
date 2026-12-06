import type {
  IAutoMovieBuildingUnit,
  IAutoMovieBuiltEnvironment,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { collectDeclaredIds } from "../validation-shared/collectDeclaredIds";
import { appendOwnership } from "./appendOwnership";
import { checkRoot } from "./checkRoot";
import { parentsOf } from "./parentsOf";

export function validateBuiltBuildings(
  environment: IAutoMovieBuiltEnvironment,
  root: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const buildingIds: Set<string> = collectDeclaredIds(
    environment.buildings,
    `${root}.buildings`,
    "building unit",
    collector,
  );
  if (environment.buildings.length === 0)
    collector.push(
      "range",
      `${root}.buildings`,
      "a built-environment work needs at least one building unit",
      environment.buildings,
    );
  const elementParents: Map<string, string | null> = parentsOf(
    environment.elements,
  );
  const spaceParents: Map<string, string | null> = parentsOf(
    environment.spaces,
  );
  const elementRoots: Set<string> = new Set();
  const spaceRoots: Set<string> = new Set();
  environment.buildings.forEach(
    (building: IAutoMovieBuildingUnit, index: number): void => {
      const path: string = `${root}.buildings[${index}]`;
      if (buildingIds.has(building.id)) {
        checkRoot(
          elementParents,
          building.element,
          `${path}.element`,
          "building root element",
          collector,
        );
        checkRoot(
          spaceParents,
          building.space,
          `${path}.space`,
          "building root space",
          collector,
        );
      }
      if (elementRoots.has(building.element))
        collector.push(
          "type",
          `${path}.element`,
          `building root element "${building.element}" is already owned by another building unit`,
          building.element,
        );
      if (spaceRoots.has(building.space))
        collector.push(
          "type",
          `${path}.space`,
          `building root space "${building.space}" is already owned by another building unit`,
          building.space,
        );
      elementRoots.add(building.element);
      spaceRoots.add(building.space);
    },
  );
  appendOwnership(
    environment.elements,
    elementParents,
    elementRoots,
    `${root}.elements`,
    "building element",
    "root element",
    collector,
  );
  appendOwnership(
    environment.spaces,
    spaceParents,
    spaceRoots,
    `${root}.spaces`,
    "logical space",
    "root space",
    collector,
  );
}
