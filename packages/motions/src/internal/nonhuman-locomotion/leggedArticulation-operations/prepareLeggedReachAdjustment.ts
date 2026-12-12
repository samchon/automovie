import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAngleRange,
  IAutoMovieFitDigitDescent,
  IAutoMovieJointConstraint,
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { RADIANS } from "../../angle-units/RADIANS";
import type { ILeggedJointBox } from "./ILeggedJointBox";
import type { prepareAdvance } from "./prepareAdvance";
import type { prepareLeggedArticulationProjection } from "./prepareLeggedArticulationProjection";
import { readLeggedArticulationExp } from "./readLeggedArticulationExp";
import { readLeggedArticulationLog } from "./readLeggedArticulationLog";

/** Refine a constrained foot key against the actual forward chain. */
export function prepareLeggedReachAdjustment(
  project: ReturnType<typeof prepareLeggedArticulationProjection>,
  advance: readonly ReturnType<typeof prepareAdvance>[],
  point: IAutoMovieVector3,
  length: number,
  rigid?: readonly IAutoMovieMotionChain.ILink[],
): (
  parent: IAutoMovieRigidTransform,
  target: IAutoMovieRigidTransform,
  base: readonly IAutoMovieQuaternion[],
) => IAutoMovieQuaternion[] {
  // Convert angular residuals to displacement over the modeled chain.
  const lever: number = length + AutoMovieEngineVector3.length(point);
  const { REFINEMENT, REFINEMENT_ANGLE }: typeof AutoMovieEngineFilmTolerance =
    AutoMovieEngineFilmTolerance;
  const step: number = Math.min(REFINEMENT / lever, REFINEMENT_ANGLE * RADIANS);
  // Bound probes in the descent change a single coordinate. In a rotation
  // vector, clipping one clinical angle can instead change all three.
  // Work directly in the box's axes where its bounds are independent.
  const boxes: (ILeggedJointBox | null)[] | undefined = rigid?.map((
    { axes, limit }: IAutoMovieMotionChain.ILink,
  ): ILeggedJointBox | null => {
    if (limit.type !== "clinical") return null;
    const c: IAutoMovieJointConstraint = limit.constraint;
    if (c.swingTwist || (c.swingDeg !== undefined && c.swingDeg !== null) ||
        c.abductionFlexed || c.twistFlexed)
      return null;
    return {
      read: AutoMovieEngineKinematics.prepareDecomposeJointRotation(axes),
      compose: AutoMovieEngineKinematics.prepareJointToQuaternion(axes),
      bounds: [c.flexion, c.abduction, c.twist].map((
        range: IAutoMovieAngleRange | null,
      ): [number, number] => [
        (range?.min ?? 0) * RADIANS,
        (range?.max ?? 0) * RADIANS,
      ]),
    };
  });
  function constrain(coordinates: readonly number[]): number[] {
    const constrained: number[] = [];
    for (const [i, limit] of project.entries()) {
      const box: ILeggedJointBox | null | undefined = boxes?.[i];
      if (box) {
        for (const [j, [min, max]] of box.bounds.entries())
          constrained.push(Math.max(min, Math.min(max, coordinates[3 * i + j]!)));
      } else {
        const { x, y, z } = readLeggedArticulationLog(limit(turn(coordinates, i)));
        constrained.push(x, y, z);
      }
    }
    return constrained;
  }
  function turn(coordinates: readonly number[], i: number): IAutoMovieQuaternion {
    const x: number = coordinates[3 * i]!;
    const y: number = coordinates[3 * i + 1]!;
    const z: number = coordinates[3 * i + 2]!;
    const box: ILeggedJointBox | null | undefined = boxes?.[i];
    return box
      ? box.compose({ flexion: x / RADIANS, abduction: y / RADIANS, twist: z / RADIANS })
      : readLeggedArticulationExp({ x, y, z });
  }
  function rotations(coordinates: readonly number[]): IAutoMovieQuaternion[] {
    return project.map((_, i): IAutoMovieQuaternion => turn(coordinates, i));
  }
  function values(turns: readonly IAutoMovieQuaternion[]): number[] {
    return turns.flatMap((turn, i): number[] => {
      const angles: IAutoMovieResolvedJointAngles | undefined = boxes?.[i]?.read(turn);
      if (angles)
        return [angles.flexion * RADIANS, angles.abduction * RADIANS, angles.twist * RADIANS];
      const { x, y, z } = readLeggedArticulationLog(turn);
      return [x, y, z];
    });
  }
  return (
    parent: IAutoMovieRigidTransform,
    target: IAutoMovieRigidTransform,
    base: readonly IAutoMovieQuaternion[],
  ): IAutoMovieQuaternion[] => {
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(target.rotation);
    const fit: ReturnType<typeof AutoMovieEngineKinematics.prepareFitDigitDescent> =
      AutoMovieEngineKinematics.prepareFitDigitDescent(3 * project.length, {
        project: constrain,
        step,
        tolerance: (): number => REFINEMENT,
        read(coordinates: readonly number[]): IAutoMovieFitDigitDescent.IReading {
          const turns: IAutoMovieQuaternion[] = rotations(coordinates);
          const frame: IAutoMovieRigidTransform = forward(parent, turns);
          const error: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(frame.position, target.position);
          const angle: IAutoMovieVector3 = readLeggedArticulationLog(
            AutoMovieEngineQuaternion.multiply(inverse, frame.rotation),
          );
          // A rigid sole has one six-dimensional pose task (Pinocchio
          // b4a2283, examples/inverse-kinematics.py). Separating its
          // attitude as a lower priority leaves a tilted foot whose terminal
          // joint cannot recover the intended plant during playback.
          const primary: number[] = [error.x, error.y, error.z];
          const orientation: number[] = [angle.x * lever, angle.y * lever, angle.z * lever];
          return rigid
            ? { primary: [...primary, ...orientation], secondary: [] }
            : { primary, secondary: orientation };
        },
      });
    return rotations(fit(values(base)));
  };

  function forward(
    parent: IAutoMovieRigidTransform,
    turns: readonly IAutoMovieQuaternion[],
  ): IAutoMovieRigidTransform {
    let frame: IAutoMovieRigidTransform = parent;
    for (const [i, link] of advance.entries()) frame = link(frame, turns[i]!);
    return {
      position: AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, point),
      ),
      rotation: frame.rotation,
    };
  }
}
