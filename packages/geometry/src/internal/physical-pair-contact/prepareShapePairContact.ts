import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareMixedContact } from "./prepareMixedContact";
import { prepareRoundContact } from "./prepareRoundContact";
import { readRoundPair } from "./readRoundPair";
import { round } from "./round";

type Pose = IAutoMovieRigidTransform;
type Contact = IAutoMoviePhysicalShapePairContact;
type Bounds = { near: number; far: number; distance: number };

/** Both directed bounds and the nearest distance survive prediction rejection. */
interface IReadContact {
  (a: Pose, b: Pose, prediction: number, bounds?: Bounds): Contact | null;
  (a: Pose, b: Pose): Contact;
}

export function prepareShapePairContact(
  shapeA: IAutoMoviePhysicalShape,
  shapeB: IAutoMoviePhysicalShape,
): IReadContact {
  const contact = preparePair(shapeA, shapeB);
  return read;

  function read(poseA: Pose, poseB: Pose, prediction: number, bounds?: Bounds): Contact | null;
  function read(poseA: Pose, poseB: Pose): Contact;
  function read(poseA: Pose, poseB: Pose, prediction = Infinity, bounds?: Bounds): Contact | null {
    const gap: Bounds = bounds ?? { near: 0, far: 0, distance: 0 };
    const result: Contact = contact(poseA, poseB, gap);
    // For a binary64 prediction p, gap <= p exactly when ceil64(gap) <= p.
    return gap.far <= prediction ? result : null;
  }
}

function preparePair(
  shapeA: IAutoMoviePhysicalShape,
  shapeB: IAutoMoviePhysicalShape,
): (poseA: Pose, poseB: Pose, gap: Bounds) => Contact {
  if (!round(shapeA) || !round(shapeB)) return prepareMixedContact(shapeA, shapeB);
  const a = prepareRoundContact(shapeA);
  const b = shapeA === shapeB ? a : prepareRoundContact(shapeB);
  return (poseA, poseB, gap) => readRoundPair(a, b, poseA, poseB, gap);
}
