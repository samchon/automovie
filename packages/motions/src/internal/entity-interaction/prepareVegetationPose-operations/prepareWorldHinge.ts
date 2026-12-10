import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type {
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISelectedHinge } from "./ISelectedHinge";
import type { IWorldHinge } from "./IWorldHinge";

/**
 * Align the joint with the bend and bind its own world rest beam.
 *
 * The branch runs along the link's `+X`, as an archetype's hinge frame lays
 * its moving part (`along`), and `AutoMovieEngineEntity.fromModel` turns a
 * lowered hinge about the link's `+Y`, square to it.
 */
export function prepareWorldHinge<Link extends string>(
  hinge: ISelectedHinge<Link>,
  rest: IAutoMovieTransform,
  wind: IAutoMovieVector3,
):
  | IAutoMovieMotionPreparationSuccess<IWorldHinge<Link>>
  | IAutoMovieEngineRefusal<"hinge"> {
  const direction: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rest.rotation,
    { x: 1, y: 0, z: 0 },
  );
  const jointAxis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rest.rotation,
    AutoMovieEngineVector3.normalize(hinge.axis),
  );
  const bendAxis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    direction,
    wind,
  );
  const alignment: number = AutoMovieEngineVector3.dot(jointAxis, bendAxis);
  const angularError: number =
    (Math.atan2(
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.cross(jointAxis, bendAxis),
      ),
      Math.abs(alignment),
    ) * 180) / Math.PI;
  if (angularError > AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE)
    return {
      success: false,
      type: "hinge",
      axis: `${hinge.path}link.axis`,
      value: angularError,
      feasible: {
        type: "range",
        minimum: 0,
        maximum: AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE,
        unit: "deg",
      },
      fix: "Align the hinge with the bend axis perpendicular to the branch and mean wind.",
    };
  return {
    success: true,
    value: {
      link: hinge.link,
      branch: { ...hinge.branch, base: rest.translation, direction },
      sign: alignment < 0 ? -1 : 1,
      path: hinge.path,
    },
  };
}
