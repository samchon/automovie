import type {
  IAutoMovieAffordance,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieTravelMotion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { identity } from "../../rigid-transforms/transform/identity";
import { DEG2RAD } from "../../rotation/quaternion/DEG2RAD";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import type { IBuildingDivision } from "./IBuildingDivision";
import type { IBuildingLeaf } from "./IBuildingLeaf";

/**
 * A moving member as a leaf about the least corner of its face.
 *
 * @param member What the joint moves.
 * @param range The joint's least and greatest value, degrees or metres.
 * @param face Its face in the model's `X` and `Y`, metres.
 */
export function seatBuildingLeaf(
  { joint, parent, model }: IBuildingDivision.IMember,
  range: IBuildingDivision.IRange,
  face: {
    min: Pick<IAutoMovieVector3, "x" | "y">;
    max: Pick<IAutoMovieVector3, "x" | "y">;
  },
): IBuildingLeaf {
  const origin: IAutoMovieVector3 = {
    x: face.min.x,
    y: face.min.y,
    z: joint.frame.translation.z,
  };
  return {
    joint: joint.id,
    parent,
    model: shift(model, origin),
    origin,
    width: face.max.x - face.min.x,
    height: face.max.y - face.min.y,
    motion: travel(joint, range, origin),
  };
}

/** The same model about another origin, fixed to what carried it. */
function shift(model: IAutoMovieModel, origin: IAutoMovieVector3): IAutoMovieModel {
  const ids: Set<string> = new Set(
    (model.affordances ?? []).map(({ id }): string => id),
  );
  const move = (frame: IAutoMovieTransform): IAutoMovieTransform => ({
    ...frame,
    translation: {
      x: frame.translation.x - origin.x,
      y: frame.translation.y - origin.y,
      z: frame.translation.z - origin.z,
    },
  });
  return {
    ...model,
    parts: model.parts.map(
      (part: IAutoMovieModelPart): IAutoMovieModelPart => ({
        ...part,
        transform: move(part.transform ?? identity()),
      }),
    ),
    affordances: (model.affordances ?? []).map(
      ({ rides, ...affordance }: IAutoMovieAffordance): IAutoMovieAffordance => ({
        ...affordance,
        frame: move(affordance.frame),
        ...(rides === undefined || !ids.has(rides) ? {} : { rides }),
      }),
    ),
  };
}

/** A joint's travel about the origin of what it moves, in radians or metres. */
function travel(
  { kind, frame }: IAutoMovieAffordance,
  { minimum, maximum }: IBuildingDivision.IRange,
  origin: IAutoMovieVector3,
): IAutoMovieTravelMotion {
  const { translation, rotation } = frame;
  return kind === "hinge"
    ? {
        kind: "revolute",
        axis: rotateVector(rotation, { x: 0, y: 1, z: 0 }),
        pivot: {
          x: translation.x - origin.x,
          y: translation.y - origin.y,
          z: translation.z - origin.z,
        },
        min: minimum * DEG2RAD,
        max: maximum * DEG2RAD,
      }
    : {
        kind: "prismatic",
        axis: rotateVector(rotation, { x: 1, y: 0, z: 0 }),
        min: minimum,
        max: maximum,
      };
}
