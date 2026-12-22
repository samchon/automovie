import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IContactGjkWorkspace } from "./IContactGjkWorkspace";
import type { IShapeContact } from "./IShapeContact";
import { createContactGjkWorkspace } from "./createContactGjkWorkspace";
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
  // Instance-owned GJK scratch workspace guarded against re-entrant callers.
  const workspace: IContactGjkWorkspace = createContactGjkWorkspace();
  let inUse: boolean = false;
  return (poseA, poseB) => {
    if (inUse) return readShapePairContact(a, b, poseA, poseB);
    inUse = true;
    try {
      return readShapePairContact(a, b, poseA, poseB, undefined, workspace);
    } finally {
      inUse = false;
    }
  };
}
