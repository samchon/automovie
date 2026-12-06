import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IShapeContact } from "./IShapeContact";
import { prepareContactShape } from "./prepareContactShape";
import { prepareRoundContact } from "./prepareRoundContact";
import { readRoundPair } from "./readRoundPair";
import { readShapePairContact } from "./readShapePairContact";
import { round } from "./round";

export function prepareShapePairContact(
  shapeA: IAutoMoviePhysicalShape,
  shapeB: IAutoMoviePhysicalShape,
): (
  poseA: IAutoMovieRigidTransform,
  poseB: IAutoMovieRigidTransform,
) => IAutoMoviePhysicalShapePairContact {
  if (round(shapeA) && round(shapeB)) {
    const a = prepareRoundContact(shapeA);
    const b = prepareRoundContact(shapeB);
    return (poseA, poseB) => readRoundPair(a, b, poseA, poseB);
  }
  const a: IShapeContact = prepareContactShape(shapeA, true);
  const b: IShapeContact = prepareContactShape(shapeB, true);
  return (poseA, poseB) => readShapePairContact(a, b, poseA, poseB);
}
