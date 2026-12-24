import type { IAutoMovieLandmarkSet } from "@automovie/interface";

import { AutoMovieHumanRigIds } from "../../skeleton/rig/AutoMovieHumanRigIds";
import type { IHumanFigure } from "./IHumanFigure";
import { keypointLayers } from "./keypointLayers";
import { keypointPlaces } from "./keypointPlaces";

/**
 * The two keypoint pictures of a person: the body with its hands, and the same with toes.
 *
 * The second one has no points of the inner face. They lie on the drawn skin, which the
 * rigid figure has not.
 */
export function figureLandmarks(
  figure: Pick<IHumanFigure, "solids" | "joints" | "face">,
): readonly IAutoMovieLandmarkSet[] {
  const { LANDMARKS } = AutoMovieHumanRigIds;
  const { body, toes } = keypointPlaces(figure);
  return [
    {
      id: LANDMARKS.body,
      label: "COCO-18 with hands",
      points: body,
      layers: keypointLayers(false),
    },
    {
      id: LANDMARKS.wholeBody,
      label: "COCO whole body",
      points: [...body, ...toes],
      layers: keypointLayers(true),
    },
  ];
}
