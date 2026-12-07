import {
  AutoMovieEngineProp,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMoviePropBox,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITrouserPlacement } from "./ITrouserPlacement";
import type { ITrouserProbe } from "./ITrouserProbe";
import type { ITrouserTube } from "./ITrouserTube";
import type { Projection } from "./Projection";
import { addToBox } from "./addToBox";
import { emptyBox } from "./emptyBox";
import { withinTube } from "./withinTube";

/** Place one solid and list the walls its projected box meets outside the tube. */
export function placeProbe(
  probe: ITrouserProbe,
  frame: IAutoMovieRigidTransform,
  project: Projection,
  tube: ITrouserTube,
): ITrouserPlacement {
  const transform: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareCompose(frame)(probe.local);
  const point = AutoMovieEngineRigidTransform.preparePoint(transform);
  const projected: IAutoMovieVector3[] = probe.corners.map(
    (corner): IAutoMovieVector3 => project(point(corner)),
  );
  if (withinTube(projected, tube)) return { transform, walls: [] };
  const shapeBox: IAutoMoviePropBox = emptyBox();
  for (const corner of projected) addToBox(shapeBox, corner);
  return {
    transform,
    walls: tube.walls.flatMap((wall, index): number[] =>
      AutoMovieEngineProp.propBoundsOverlap(shapeBox, wall) ? [index] : [],
    ),
  };
}
