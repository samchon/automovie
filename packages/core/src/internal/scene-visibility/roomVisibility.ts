import { AutoMovieGeometryText } from "@automovie/geometry";
import {
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltSpace,
  IAutoMovieVector3,
  type IAutoMovieRoomVisibility,
  type IAutoMovieRoomVisibilityQuery,
} from "@automovie/interface";

import { builtSpaceContainsPoint } from "../built-space-volume/builtSpaceContainsPoint";
import { AutoMovieGeometryBuiltSpaceObservationOperations as SharedBuiltSpaceObservation } from "@automovie/geometry";
const builtSpaceStatesVolume = SharedBuiltSpaceObservation.builtSpaceStatesVolume;

import { reach } from "./reach";

const compareCodeUnits = AutoMovieGeometryText.compareCodeUnits;

export function roomVisibility(
  props: IAutoMovieRoomVisibilityQuery,
): IAutoMovieRoomVisibility {
  const {
    environment,
    camera,
  }: { environment: IAutoMovieBuiltEnvironment; camera: IAutoMovieVector3 } =
    props;
  const all: string[] = environment.spaces
    .map((space: IAutoMovieBuiltSpace): string => space.id)
    .sort(compareCodeUnits);
  const parents: Set<string> = new Set(
    environment.spaces
      .map((space: IAutoMovieBuiltSpace): string | null => space.parent)
      .flatMap((parent: string | null): string[] =>
        parent === null ? [] : [parent],
      ),
  );
  const leaves: IAutoMovieBuiltSpace[] = environment.spaces.filter(
    (space: IAutoMovieBuiltSpace): boolean => !parents.has(space.id),
  );

  const cellless: string[] = leaves
    .filter(
      (space: IAutoMovieBuiltSpace): boolean =>
        builtSpaceStatesVolume(space) === false,
    )
    .map((space: IAutoMovieBuiltSpace): string => space.id)
    .sort(compareCodeUnits);
  const containing: string[] = leaves
    .filter((space: IAutoMovieBuiltSpace): boolean =>
      builtSpaceContainsPoint(space, camera),
    )
    .map((space: IAutoMovieBuiltSpace): string => space.id)
    .sort(compareCodeUnits);
  if (containing.length === 0)
    // With an unknown extent in the building the camera may be standing in it,
    // so "outside every space" is a claim the design does not support. Placement
    // and proof are separate facts and neither is guessed to fill the other in.
    return cellless.length === 0
      ? {
          version: 1,
          camera: null,
          cameraPlacement: "exterior",
          hidden: [],
          visible: all,
          inconclusive:
            "the camera is outside every declared leaf space, so no interior cell can be proved unseen",
        }
      : {
          version: 1,
          camera: null,
          cameraPlacement: "ambiguous",
          hidden: [],
          visible: all,
          inconclusive: `the camera lies in no celled leaf space while leaf space "${cellless[0]!}" declares no cells, so its placement is not determined`,
        };
  if (containing.length > 1)
    return {
      version: 1,
      camera: null,
      cameraPlacement: "ambiguous",
      hidden: [],
      visible: all,
      inconclusive: `the camera lies in ${containing.length} overlapping leaf spaces (${containing.join(", ")}), so its cell is not determined`,
    };

  const origin: string = containing[0]!;
  if (cellless.length !== 0)
    // Placement is settled, the proof is not: an unknown extent anywhere in the
    // building could carry a sight line into any cell.
    return {
      version: 1,
      camera: origin,
      cameraPlacement: "interior",
      hidden: [],
      visible: all,
      inconclusive: `leaf space "${cellless[0]!}" declares no cells, so its extent is unknown and no sight line through it can be ruled out`,
    };
  const reachable: Set<string> = reach(environment, origin);
  return {
    version: 1,
    camera: origin,
    cameraPlacement: "interior",
    hidden: all.filter((id: string): boolean => !reachable.has(id)),
    visible: all.filter((id: string): boolean => reachable.has(id)),
    inconclusive: null,
  };
}
