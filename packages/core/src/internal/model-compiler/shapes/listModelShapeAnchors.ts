import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { replaceModelShapeAnchors } from "./replaceModelShapeAnchors";

/** The anchors among a shape's points, in their order. */
export function listModelShapeAnchors(
  shape: IAutoMovieModelShape,
): IAutoMovieModelAnchor[] {
  const anchors: IAutoMovieModelAnchor[] = [];
  replaceModelShapeAnchors(shape, (anchor: IAutoMovieModelAnchor): IAutoMovieVector3 => {
    anchors.push(anchor);
    return { x: 0, y: 0, z: 0 };
  });
  return anchors;
}
