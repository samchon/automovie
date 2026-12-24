import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMoviePreparedJointRotationFrame,
  IAutoMovieQuaternion,
  IAutoMovieScanJointRom,
} from "@automovie/interface";

import { AutoMovieGeometryJointRomOperations } from "../../operations/AutoMovieGeometryJointRomOperations";

type IRomGate = AutoMovieGeometryJointRomOperations.IRomGate;
const gatedRange = AutoMovieGeometryJointRomOperations.gatedRange;
const prepareGate = AutoMovieGeometryJointRomOperations.prepareGate;

export function prepareRotatedJointRomScan(
  bone: AutoMovieHumanoidBone,
  constraint: IAutoMovieJointConstraint | null,
  rig?: IAutoMoviePreparedJointRotationFrame,
): ((rotation: IAutoMovieQuaternion) => number) | null {
  if (constraint === null) return null;
  const swingTwist: IAutoMovieJointConstraint["swingTwist"] =
    constraint.swingTwist;
  if (swingTwist === undefined || swingTwist === null) return null;
  const range: IAutoMoviePreparedJointRotationFrame | undefined = gatedRange(
    bone,
    constraint,
    rig,
  );
  if (range === undefined) return null;
  const gate: IRomGate = prepareGate(swingTwist, range);
  return (rotation: IAutoMovieQuaternion): number => {
    let total: number = 0;
    gate(
      rotation,
      (
        _part: IAutoMovieScanJointRom.Part,
        _actual: number,
        overshoot: number,
      ): void => {
        total += overshoot;
      },
    );
    return total;
  };
}
