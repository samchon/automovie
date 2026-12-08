import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieCapsuleShape,
  IAutoMovieCylinderShape,
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IEquineHeadClearanceBar } from "./IEquineHeadClearanceBar";
import type { IEquineHeadClearanceSegment } from "./IEquineHeadClearanceSegment";
import { shapeEquineHeadClearance } from "./shapeEquineHeadClearance";

/**
 * Read a displayed bar by id, using the rest slot and half axis while they
 * still match.
 * @param bar The prepared bar.
 * @param parts The displayed parts.
 * @returns The bar's model-space axis and radius.
 */
export function bindEquineHeadClearance(
  bar: IEquineHeadClearanceBar,
  parts: readonly IAutoMovieModelPart[],
): IEquineHeadClearanceSegment {
  const slot: IAutoMovieModelPart | undefined = parts[bar.index];
  const part: IAutoMovieModelPart | undefined =
    slot?.id === bar.id
      ? slot
      : parts.find(
          (candidate: IAutoMovieModelPart): boolean => candidate.id === bar.id,
        );
  const shape: IAutoMovieCapsuleShape | IAutoMovieCylinderShape =
    shapeEquineHeadClearance(part, bar.id);
  const transform: IAutoMovieTransform = part!.transform!;
  const half: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    transform.rotation,
    shape.height === bar.height ? bar.half : { x: 0, y: shape.height / 2, z: 0 },
  );
  return {
    id: bar.id,
    from: AutoMovieEngineVector3.subtract(transform.translation, half),
    to: AutoMovieEngineVector3.add(transform.translation, half),
    radius: shape.radius,
  };
}
