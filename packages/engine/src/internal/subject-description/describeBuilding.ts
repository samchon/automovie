import { IAutoMovieBuildingUnit, IAutoMovieBuiltElement, IAutoMovieSubjectBox, IAutoMovieSubjectDescription, type IAutoMovieBuiltEnvironment } from "@automovie/interface";
import { instanceSetPlacementBounds } from "../built-placement/instanceSetPlacementBounds";
import { builtSpaceSubtree } from "../built-space-volume/builtSpaceSubtree";
import { elementSubtree } from "../built-topology/elementSubtree";
import { unionSubjectBoxes } from "../shot-framing/unionSubjectBoxes";
import { address } from "./address";
import { memberSummary } from "./memberSummary";

export function describeBuilding(
  environment: IAutoMovieBuiltEnvironment,
  building: IAutoMovieBuildingUnit,
  boxes: readonly (readonly IAutoMovieSubjectBox[] | undefined)[],
  revision: string,
  memberOffset: number,
): IAutoMovieSubjectDescription {
  const content: IAutoMovieSubjectBox[] = [];
  for (const id of elementSubtree(
    environment.elements,
    [building.element],
  ))
    for (const box of boxes[
      environment.elements.findIndex(
        (element: IAutoMovieBuiltElement): boolean => element.id === id,
      )
    ] ?? [])
      content.push(box);
  const rooms: string[] = builtSpaceSubtree(
    environment.spaces,
    building.space,
  );
  for (const population of environment.populations ?? [])
    if (rooms.includes(population.space))
      content.push(
        instanceSetPlacementBounds(
          population.set,
          population.prototypeBounds,
        ),
      );
  const subjectAddress: string = address(
    "building",
    environment.id,
    building.id,
  );
  return {
    version: 1,
    revision,
    id: subjectAddress,
    kind: "building",
    semanticKind: "building",
    name: building.id,
    prototype: null,
    placement: subjectAddress,
    owner: null,
    model: null,
    space: null,
    transform: null,
    bounds: {
      declared: null,
      content: unionSubjectBoxes(content),
      coordinateSpace: "world",
    },
    materials: [],
    members: memberSummary(
      [
        address(
          "element",
          `${environment.id}/${building.element}`,
        ),
        address(
          "space",
          environment.id,
          building.space,
        ),
      ],
      memberOffset,
    ),
  };
}
