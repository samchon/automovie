import {
  AutoMovieCoreDefaultJointAxes,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieFitDigitDescent,
  IAutoMovieJointAxes,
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
import { inverseRightJacobian } from "./prepareLeggedArticulation-operations/inverseRightJacobian";
import type { prepareLeggedArticulationProjection } from "./prepareLeggedArticulationProjection";
import { readLeggedArticulationExp } from "./readLeggedArticulationExp";
import { readLeggedArticulationLog } from "./readLeggedArticulationLog";

/**
 * Refine a constrained foot key against the actual forward chain.
 *
 * Uses compact active clinical coordinates and the exact analytic geometric
 * Jacobian (Pinocchio `examples/inverse-kinematics.py`; Sola et al. 2018 eq. 145)
 * when all joints have separable clinical box bounds.
 */
export function prepareLeggedReachAdjustment(
  project: ReturnType<typeof prepareLeggedArticulationProjection>,
  advance: readonly ReturnType<typeof prepareAdvance>[],
  point: IAutoMovieVector3,
  length: number,
  chain?: readonly IAutoMovieMotionChain.ILink[],
  rigid: boolean = chain !== undefined,
): (
  parent: IAutoMovieRigidTransform,
  target: IAutoMovieRigidTransform,
  base: readonly IAutoMovieQuaternion[],
) => IAutoMovieQuaternion[] {
  function axisAngleRad(
    axis: IAutoMovieVector3,
    radians: number,
  ): IAutoMovieQuaternion {
    if (radians === 0) return { x: 0, y: 0, z: 0, w: 1 };
    const half: number = radians * 0.5;
    const s: number = Math.sin(half);
    return {
      x: axis.x * s,
      y: axis.y * s,
      z: axis.z * s,
      w: Math.cos(half),
    };
  }
  // Convert angular residuals to displacement over the modeled chain.
  const lever: number = length + AutoMovieCoreVector3.length(point);
  const { REFINEMENT, REFINEMENT_ANGLE }: typeof AutoMovieCoreFilmTolerance =
    AutoMovieCoreFilmTolerance;
  const step: number = Math.min(REFINEMENT / lever, REFINEMENT_ANGLE * RADIANS);

  // Compact active variables: drop zero-width immobile clinical axes so the
  // normal system and Jacobian only carry actual degrees of freedom.
  let activeCount: number = 0;
  const activeMin: number[] = [];
  const activeMax: number[] = [];
  const rotVecStart: number[] = new Array<number>(project.length).fill(-1);
  const boxes: (ILeggedJointBox | null)[] | undefined = chain?.map((
    { axes, limit }: IAutoMovieMotionChain.ILink,
    linkIndex: number,
  ): ILeggedJointBox | null => {
    if (limit.type !== "clinical") {
      rotVecStart[linkIndex] = activeCount;
      activeCount += 3;
      return null;
    }
    const c: IAutoMovieJointConstraint = limit.constraint;
    if (c.swingTwist || (c.swingDeg !== undefined && c.swingDeg !== null) ||
        c.abductionFlexed || c.twistFlexed) {
      rotVecStart[linkIndex] = activeCount;
      activeCount += 3;
      return null;
    }
    const basis: IAutoMovieJointAxes = AutoMovieCoreKinematics.normalizeJointAxes(
      axes ?? AutoMovieCoreDefaultJointAxes,
      "leggedReachAdjustment",
    );
    const order: 0 | 1 | 2 =
      basis.rotationOrder === "flexion-abduction-twist"
        ? 0
        : basis.twistPlacement === "distal"
          ? 1
          : 2;
    const axis1: IAutoMovieVector3 =
      order === 0 ? basis.flexion : order === 1 ? basis.abduction : basis.twist;
    const axis2: IAutoMovieVector3 = order === 1 ? basis.flexion : basis.abduction;
    const axis3: IAutoMovieVector3 = order === 2 ? basis.flexion : basis.twist;
    const clinOfSlot: readonly [0 | 1 | 2, 0 | 1 | 2, 0 | 1 | 2] =
      order === 0 ? [0, 1, 2] : order === 1 ? [1, 0, 2] : [2, 1, 0];
    const bounds: [readonly [number, number], readonly [number, number], readonly [number, number]] = [
      [(c.flexion?.min ?? 0) * RADIANS, (c.flexion?.max ?? 0) * RADIANS],
      [(c.abduction?.min ?? 0) * RADIANS, (c.abduction?.max ?? 0) * RADIANS],
      [(c.twist?.min ?? 0) * RADIANS, (c.twist?.max ?? 0) * RADIANS],
    ];
    const vars: [number, number, number] = [-1, -1, -1];
    const fixed: [number, number, number] = [bounds[0][0], bounds[1][0], bounds[2][0]];
    for (let j: number = 0; j < 3; ++j) {
      const [min, max] = bounds[j]!;
      if (max > min) {
        vars[j] = activeCount++;
        activeMin.push(min);
        activeMax.push(max);
      }
    }
    return {
      read: AutoMovieCoreKinematics.prepareDecomposeJointRotation(basis),
      compose: AutoMovieCoreKinematics.prepareJointToQuaternion(basis),
      bounds,
      vars,
      fixed,
      order,
      axis1,
      axis2,
      axis3,
      clinOfSlot,
    };
  });
  if (boxes === undefined) {
    for (let i: number = 0; i < project.length; ++i) {
      rotVecStart[i] = activeCount;
      activeCount += 3;
    }
  }
  const allBoxes: boolean = boxes !== undefined &&
    boxes.every((box): boolean => box !== null);
  const restPositions: readonly IAutoMovieVector3[] | undefined = chain?.map(
    (link: IAutoMovieMotionChain.ILink): IAutoMovieVector3 => link.rest.position,
  );
  const restRotations: readonly IAutoMovieQuaternion[] | undefined = chain?.map(
    (link: IAutoMovieMotionChain.ILink): IAutoMovieQuaternion =>
      AutoMovieCoreQuaternion.normalize(link.rest.rotation),
  );

  function constrain(coordinates: readonly number[]): number[] {
    if (allBoxes) {
      const constrained: number[] = new Array<number>(activeCount);
      for (let c: number = 0; c < activeCount; ++c) {
        const value: number = coordinates[c]!;
        const min: number = activeMin[c]!;
        const max: number = activeMax[c]!;
        constrained[c] = value < min ? min : value > max ? max : value;
      }
      return constrained;
    }
    const constrained: number[] = new Array<number>(activeCount);
    for (let i: number = 0; i < project.length; ++i) {
      const box: ILeggedJointBox | null | undefined = boxes?.[i];
      if (box) {
        for (let j: number = 0; j < 3; ++j) {
          const col: number = box.vars[j]!;
          if (col < 0) continue;
          const [min, max] = box.bounds[j]!;
          const value: number = coordinates[col]!;
          constrained[col] = value < min ? min : value > max ? max : value;
        }
      } else {
        const at: number = rotVecStart[i]!;
        const { x, y, z } = readLeggedArticulationLog(
          project[i]!(turn(coordinates, i)),
        );
        constrained[at] = x;
        constrained[at + 1] = y;
        constrained[at + 2] = z;
      }
    }
    return constrained;
  }

  const projectCoordinate: ((index: number, value: number) => number) | undefined =
    allBoxes
      ? (index: number, value: number): number => {
          const min: number = activeMin[index]!;
          const max: number = activeMax[index]!;
          return value < min ? min : value > max ? max : value;
        }
      : undefined;

  function turn(
    coordinates: readonly number[],
    i: number,
  ): IAutoMovieQuaternion {
    const box: ILeggedJointBox | null | undefined = boxes?.[i];
    if (box) {
      const x: number = box.vars[0] >= 0
        ? coordinates[box.vars[0]]!
        : box.fixed[0];
      const y: number = box.vars[1] >= 0
        ? coordinates[box.vars[1]]!
        : box.fixed[1];
      const z: number = box.vars[2] >= 0
        ? coordinates[box.vars[2]]!
        : box.fixed[2];
      return box.compose({
        flexion: x / RADIANS,
        abduction: y / RADIANS,
        twist: z / RADIANS,
      });
    }
    const at: number = rotVecStart[i]!;
    return readLeggedArticulationExp({
      x: coordinates[at]!,
      y: coordinates[at + 1]!,
      z: coordinates[at + 2]!,
    });
  }

  function rotations(coordinates: readonly number[]): IAutoMovieQuaternion[] {
    const out: IAutoMovieQuaternion[] = new Array<IAutoMovieQuaternion>(
      project.length,
    );
    for (let i: number = 0; i < project.length; ++i)
      out[i] = turn(coordinates, i);
    return out;
  }

  function values(turns: readonly IAutoMovieQuaternion[]): number[] {
    const out: number[] = new Array<number>(activeCount);
    for (let i: number = 0; i < turns.length; ++i) {
      const box: ILeggedJointBox | null | undefined = boxes?.[i];
      if (box) {
        const angles: IAutoMovieResolvedJointAngles = box.read(turns[i]!);
        const raw: readonly [number, number, number] = [
          angles.flexion * RADIANS,
          angles.abduction * RADIANS,
          angles.twist * RADIANS,
        ];
        for (let j: number = 0; j < 3; ++j) {
          const col: number = box.vars[j]!;
          if (col >= 0) out[col] = raw[j]!;
        }
      } else {
        const at: number = rotVecStart[i]!;
        const { x, y, z } = readLeggedArticulationLog(turns[i]!);
        out[at] = x;
        out[at + 1] = y;
        out[at + 2] = z;
      }
    }
    return out;
  }

  return (
    parent: IAutoMovieRigidTransform,
    target: IAutoMovieRigidTransform,
    base: readonly IAutoMovieQuaternion[],
  ): IAutoMovieQuaternion[] => {
    const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
      target.rotation,
    );
    const fit: ReturnType<typeof AutoMovieCoreKinematics.prepareFitDigitDescent> =
      AutoMovieCoreKinematics.prepareFitDigitDescent(activeCount, {
        project: constrain,
        ...(projectCoordinate ? { projectCoordinate } : {}),
        ...(rigid ? { stopAtTolerance: true } : {}),
        step,
        tolerance: (): number => REFINEMENT,
        read(
          coordinates: readonly number[],
        ): IAutoMovieFitDigitDescent.IReading {
          if (
            allBoxes && boxes !== undefined && restPositions !== undefined && restRotations !== undefined
          ) {
            const colJointPos: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(activeCount);
            const colOmega: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(activeCount);
            let frame: IAutoMovieRigidTransform = parent;
            for (let i: number = 0; i < boxes.length; ++i) {
              const box: ILeggedJointBox = boxes[i]!;
              const aF: number = box.vars[0] >= 0 ? coordinates[box.vars[0]]! : box.fixed[0];
              const aA: number = box.vars[1] >= 0 ? coordinates[box.vars[1]]! : box.fixed[1];
              const aT: number = box.vars[2] >= 0 ? coordinates[box.vars[2]]! : box.fixed[2];
              const t1: number = box.order === 0 ? aF : box.order === 1 ? aA : aT;
              const t2: number = box.order === 1 ? aF : aA;
              const t3: number = box.order === 2 ? aF : aT;
              const q1: IAutoMovieQuaternion = axisAngleRad(box.axis1, t1);
              const q2: IAutoMovieQuaternion = axisAngleRad(box.axis2, t2);
              const q3: IAutoMovieQuaternion = axisAngleRad(box.axis3, t3);
              const jointPos: IAutoMovieVector3 = AutoMovieCoreVector3.add(
                frame.position,
                AutoMovieCoreQuaternion.rotateVector(frame.rotation, restPositions[i]!),
              );
              const restWorld: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
                frame.rotation,
                restRotations[i]!,
              );
              const after1: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(restWorld, q1);
              const after2: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(after1, q2);
              const worldRot: IAutoMovieQuaternion = AutoMovieCoreQuaternion.normalize(
                AutoMovieCoreQuaternion.multiply(after2, q3),
              );
              const c0: number = box.vars[box.clinOfSlot[0]]!;
              if (c0 >= 0) {
                colJointPos[c0] = jointPos;
                colOmega[c0] = AutoMovieCoreQuaternion.rotateVector(restWorld, box.axis1);
              }
              const c1: number = box.vars[box.clinOfSlot[1]]!;
              if (c1 >= 0) {
                colJointPos[c1] = jointPos;
                colOmega[c1] = AutoMovieCoreQuaternion.rotateVector(after1, box.axis2);
              }
              const c2: number = box.vars[box.clinOfSlot[2]]!;
              if (c2 >= 0) {
                colJointPos[c2] = jointPos;
                colOmega[c2] = AutoMovieCoreQuaternion.rotateVector(after2, box.axis3);
              }
              frame = { position: jointPos, rotation: worldRot };
            }
            const endPos: IAutoMovieVector3 = AutoMovieCoreVector3.add(
              frame.position,
              AutoMovieCoreQuaternion.rotateVector(frame.rotation, point),
            );
            const endRot: IAutoMovieQuaternion = frame.rotation;
            const error: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(endPos, target.position);
            const angle: IAutoMovieVector3 = readLeggedArticulationLog(
              AutoMovieCoreQuaternion.multiply(inverse, endRot),
            );
            const primary: number[] = rigid
              ? [error.x, error.y, error.z, angle.x * lever, angle.y * lever, angle.z * lever]
              : [error.x, error.y, error.z];
            const secondary: number[] = rigid
              ? []
              : [angle.x * lever, angle.y * lever, angle.z * lever];
            const phiAngle: number = Math.hypot(angle.x, angle.y, angle.z);
            return {
              primary,
              secondary,
              ...(phiAngle < Math.PI - 1e-3
                ? {
                    jacobian(): number[][] {
                      const invEndRot: IAutoMovieQuaternion =
                        AutoMovieCoreQuaternion.inverse(endRot);
                      const j0: number[] = new Array<number>(activeCount);
                      const j1: number[] = new Array<number>(activeCount);
                      const j2: number[] = new Array<number>(activeCount);
                      const j3: number[] = new Array<number>(activeCount);
                      const j4: number[] = new Array<number>(activeCount);
                      const j5: number[] = new Array<number>(activeCount);
                      for (let col: number = 0; col < activeCount; ++col) {
                        const jp: IAutoMovieVector3 = colJointPos[col]!;
                        const w: IAutoMovieVector3 = colOmega[col]!;
                        const rx: number = endPos.x - jp.x;
                        const ry: number = endPos.y - jp.y;
                        const rz: number = endPos.z - jp.z;
                        j0[col] = w.y * rz - w.z * ry;
                        j1[col] = w.z * rx - w.x * rz;
                        j2[col] = w.x * ry - w.y * rx;
                        const wBody: IAutoMovieVector3 =
                          AutoMovieCoreQuaternion.rotateVector(invEndRot, w);
                        const dPhi: IAutoMovieVector3 = inverseRightJacobian(angle, wBody);
                        j3[col] = dPhi.x * lever;
                        j4[col] = dPhi.y * lever;
                        j5[col] = dPhi.z * lever;
                      }
                      return [j0, j1, j2, j3, j4, j5];
                    },
                  }
                : {}),
            };
          }
          const turns: IAutoMovieQuaternion[] = rotations(coordinates);
          const frame: IAutoMovieRigidTransform = forward(parent, turns);
          const error: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(frame.position, target.position);
          const angle: IAutoMovieVector3 = readLeggedArticulationLog(
            AutoMovieCoreQuaternion.multiply(inverse, frame.rotation),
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
      position: AutoMovieCoreVector3.add(
        frame.position,
        AutoMovieCoreQuaternion.rotateVector(frame.rotation, point),
      ),
      rotation: frame.rotation,
    };
  }
}
