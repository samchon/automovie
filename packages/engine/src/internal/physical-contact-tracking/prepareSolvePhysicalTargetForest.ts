import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMoviePhysicalSegment,
  IAutoMovieRigidTransform,
  IAutoMovieSolvePhysicalArticulationTargets,
  IAutoMovieSolvePhysicalTargetStep,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import { PHYSICAL_TARGET_LIMITS } from "../physical-simulation/PHYSICAL_TARGET_LIMITS";

/**
 * Prepare the fit of metre residuals across one or more fixed-root articulation
 * trees. The caller supplies admitted topology and globally unique joint and
 * bone names. Coordinates are bounded joint radians. The projected poses keep
 * each pivot.
 * Returns: The fit of one moment's targets, given its residual and
 * linearization.
 */
export function prepareSolvePhysicalTargetForest(
  fixed: Pick<IPhysicalTargetForestInput, "segments" | "joints" | "bones">,
): (
  moment: Omit<IPhysicalTargetForestInput, "segments" | "joints" | "bones">,
) => IPhysicalTargetForestResult {
  // Whether every fitted bone is a declared segment.
  const declared: boolean =
    fixed.bones.length !== 0 &&
    fixed.bones.every((bone: string): boolean =>
      fixed.segments.some(
        (segment: Pick<IAutoMoviePhysicalSegment, "bone">): boolean =>
          segment.bone === bone,
      ),
    );
  const joints: IAutoMoviePhysicalJoint[] = fixed.joints.filter(
    (joint: IAutoMoviePhysicalJoint): boolean =>
      fixed.bones.includes(joint.child),
  );
  const coordinates: ISolvePhysicalTargetForestCoordinate[] = joints.flatMap(
    (
      joint: IAutoMoviePhysicalJoint,
      at: number,
    ): ISolvePhysicalTargetForestCoordinate[] =>
      joint.axes
        .filter(
          (axis: IAutoMoviePhysicalJointAxis): boolean =>
            axis.maximum > axis.minimum,
        )
        .map(
          (
            axis: IAutoMoviePhysicalJointAxis,
          ): ISolvePhysicalTargetForestCoordinate => ({ at, joint, axis }),
        ),
  );
  // The bones each joint carries and its coordinates' places, in the joints'
  // order.
  const descendants: string[][] = joints.map(
    (joint: IAutoMoviePhysicalJoint): string[] =>
      subtree(fixed.joints, joint.child),
  );
  const places: number[][] = joints.map((): number[] => []);
  for (const [index, { at }] of coordinates.entries()) places[at]!.push(index);
  const build: (
    input: Omit<IPhysicalTargetForestInput, "segments" | "joints" | "bones">,
    parameters: readonly number[],
    base?: Readonly<Record<string, IAutoMovieRigidTransform>>,
    previous?: readonly number[],
  ) => Record<string, IAutoMovieRigidTransform> = prepareBuild(
    joints,
    coordinates,
    places,
    descendants,
  );
  return (
    input: Omit<IPhysicalTargetForestInput, "segments" | "joints" | "bones">,
  ): IPhysicalTargetForestResult => {
    if (
    input.iterations < 1 ||
    input.iterations > 64 ||
    input.tolerance <= 0 ||
    !declared
  )
    throw new Error("Invalid articulated target solve");
    if (coordinates.length > PHYSICAL_TARGET_LIMITS.coordinates)
    throw new Error("Articulated target coordinate budget exceeded");
    let values: number[] = coordinates.map(
    ({
      joint,
      axis,
    }: {
      joint: IAutoMoviePhysicalJoint;
      axis: IAutoMoviePhysicalJointAxis;
    }): number => {
      const relative: IAutoMovieRigidTransform["rotation"] =
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(
            AutoMovieEngineQuaternion.multiply(
              input.targets[joint.parent]!.rotation,
              joint.parentFrame.rotation,
            ),
          ),
          AutoMovieEngineQuaternion.multiply(
            input.targets[joint.child]!.rotation,
            joint.childFrame.rotation,
          ),
        );
      const angle: number =
        2 *
        Math.atan2(
          relative[axis.axis] * (relative.w < 0 ? -1 : 1),
          Math.abs(relative.w),
        );
      return Math.max(axis.minimum, Math.min(axis.maximum, angle));
    },
  );
    let targets: Record<string, IAutoMovieRigidTransform> = build(
      input,
      values,
    );
    let errors: number[] = admitResidual(input.measure(targets));
  // Residual dimensions remain invariant during every probe.
    const rows: number = errors.length;
    function measure(
    poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
  ): number[] {
      const result: number[] = admitResidual(input.measure(poses));
      if (result.length !== rows)
      throw new Error("Invalid articulated target residual budget");
      return result;
    }
    let iterations: number = 0;
    while (
    iterations < input.iterations &&
    Math.hypot(...errors) > input.tolerance &&
    coordinates.length
  ) {
      iterations++;
      const model: (
      poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
      moved?: readonly string[],
    ) => number[] = input.linearize?.(targets) ?? measure;
      const baseline: number[] = model(targets);
      if (baseline.length !== errors.length)
      throw new Error("Invalid articulated target linearization");
    // One-sided columns: a row that is the least of several linear pieces
    // (a contact patch) has a different slope each way. The one-sided step
    // solves with each coordinate's slope on the side it moves to, re-solving
    // while a coordinate changes side, so its model is exact to first order
    // in the orthant the step lands in (the orthant-wise linearization of
    // Andrew and Gao 2007).
      function probe(index: number, direction: number): number[] {
        const { at, axis }: (typeof coordinates)[number] = coordinates[index]!;
        const room: number =
        direction > 0
          ? axis.maximum - values[index]!
          : values[index]! - axis.minimum;
        const step: number =
        room >= 1e-4
          ? direction * Math.min(1e-4, room)
          : -direction *
            Math.min(
              1e-4,
              direction > 0
                ? values[index]! - axis.minimum
                : axis.maximum - values[index]!,
            );
        if (step === 0) return errors.map((): number => 0);
        const shifted: number[] = [...values];
        shifted[index] = shifted[index]! + step;
        const residual: number[] = model(
          build(input, shifted, targets, values),
          descendants[at]!,
        );
        if (residual.length !== errors.length)
        throw new Error("Invalid articulated target linearization");
        return residual.map(
        (value: number, row: number): number => (value - baseline[row]!) / step,
      );
      }
      const forward: number[][] = coordinates.map(
        (_: (typeof coordinates)[number], index: number): number[] =>
          probe(index, 1),
      );
      const bounds: IAutoMovieSolvePhysicalTargetStep.IInput["coordinates"] =
      coordinates.map(
        (
          { axis }: (typeof coordinates)[number],
          index: number,
        ): IAutoMovieSolvePhysicalTargetStep.IInput["coordinates"][number] => ({
          value: values[index]!,
          minimum: axis.minimum,
          maximum: axis.maximum,
        }),
      );
      function solve(columns: number[][]): number[] {
        return AutoMovieEnginePhysics.solvePhysicalTargetStep({
          columns,
          errors,
          coordinates: bounds,
          damping: 0.001,
        });
      }
    // The ordinary step reads every slope forward; when no backtrack of it
    // lowers the measured residual, the one-sided step is tried.
      const plain: number[] = solve(forward);
      function oneSided(): number[] {
        const sides: number[] = coordinates.map((): number => 1);
        const backward: (number[] | undefined)[] = coordinates.map(
          (): undefined => undefined,
        );
        let delta: number[] = plain;
        for (let round: number = 0; round < coordinates.length; round++) {
          let changed: boolean = false;
          for (let index: number = 0; index < coordinates.length; index++) {
            const side: number = delta[index]! < 0 ? -1 : 1;
            if (side === sides[index]) continue;
            sides[index] = side;
            if (side < 0 && backward[index] === undefined)
            backward[index] = probe(index, -1);
            changed = true;
          }
          if (!changed) break;
          delta = solve(
          coordinates.map(
            (_: (typeof coordinates)[number], index: number): number[] =>
              sides[index]! < 0 ? backward[index]! : forward[index]!,
          ),
        );
        }
      // A coordinate still on the other side than its slope is held, so the
      // step stays inside the orthant its model describes.
        return delta.map((value: number, index: number): number =>
          (value < 0 ? -1 : 1) === sides[index] ? value : 0,
        );
      }
      let accepted: boolean = false;
      const before: number = Math.hypot(...errors);
      for (const direction of [(): number[] => plain, oneSided]) {
        const delta: number[] = direction();
        const scale: number = Math.min(
          1,
          0.25 / Math.max(1e-30, Math.hypot(...delta)),
        );
        for (let backtrack: number = 0; backtrack < 8; backtrack++) {
          const candidate: number[] = values.map(
            (value: number, index: number): number =>
              Math.max(
                coordinates[index]!.axis.minimum,
                Math.min(
                  coordinates[index]!.axis.maximum,
                  value + delta[index]! * scale * 2 ** -backtrack,
                ),
              ),
          );
          const poses: Record<string, IAutoMovieRigidTransform> = build(
            input,
            candidate,
            targets,
            values,
          );
          const residual: number[] = measure(poses);
          if (Math.hypot(...residual) >= before) continue;
          values = candidate;
          targets = poses;
          errors = residual;
          accepted = true;
          break;
        }
        if (accepted) break;
      }
      if (
      !accepted ||
      before - Math.hypot(...errors) <=
        64 * Number.EPSILON * Math.max(1, before)
    )
      break;
    }
    return { targets, residual: Math.hypot(...errors), iterations };
  };
}

/**
 * Admit a residual's dimension.
 */
function admitResidual(residual: number[]): number[] {
  if (!residual.length || residual.length > PHYSICAL_TARGET_LIMITS.rows)
    throw new Error("Invalid articulated target residual budget");
  return residual;
}

/**
 * A bone and every bone below it, depth first.
 */
function subtree(
  joints: readonly IAutoMoviePhysicalJoint[],
  bone: string,
): string[] {
  return [
    bone,
    ...joints
      .filter((joint): boolean => joint.parent === bone)
      .flatMap((joint): string[] => subtree(joints, joint.child)),
  ];
}

/**
 * Prepare the poses of a candidate. They admit the seed once, then own only
 * branches changed from the accepted pose. The shared setter replaces vectors on
 * mutable pose shells, so unchanged accepted branches remain borrowed and
 * untouched.
 */
function prepareBuild(
  joints: readonly IAutoMoviePhysicalJoint[],
  coordinates: readonly ISolvePhysicalTargetForestCoordinate[],
  places: readonly (readonly number[])[],
  descendants: readonly string[][],
): (
  input: Pick<IPhysicalTargetForestInput, "targets">,
  parameters: readonly number[],
  base?: Readonly<Record<string, IAutoMovieRigidTransform>>,
  previous?: readonly number[],
) => Record<string, IAutoMovieRigidTransform> {
  const updates = joints.map((joint, index) => ({
    project: AutoMovieEnginePhysics.prepareProjectPhysicalJointRotation(joint),
    set: AutoMovieEnginePhysics.prepareSetPhysicalTargetJointRotation(
      joint,
      descendants[index]!,
    ),
  }));
  return (
    input: Pick<IPhysicalTargetForestInput, "targets">,
    parameters: readonly number[],
    base?: Readonly<Record<string, IAutoMovieRigidTransform>>,
    previous?: readonly number[],
  ): Record<string, IAutoMovieRigidTransform> => {
    const changed: boolean[] = joints.map((): boolean => false);
    for (const [index, { at }] of coordinates.entries())
      if (previous === undefined || parameters[index] !== previous[index])
        changed[at] = true;
    let poses: Record<string, IAutoMovieRigidTransform> = base
      ? { ...base }
      : Object.fromEntries(
          Object.entries(input.targets).map(
            ([bone, pose]: [string, IAutoMovieRigidTransform]): [
              string,
              IAutoMovieRigidTransform,
            ] => [
              bone,
              {
                position: { ...pose.position },
                rotation: { ...pose.rotation },
              },
            ],
          ),
        );
    if (base)
      for (const [at, bones] of descendants.entries())
        if (changed[at])
          for (const bone of bones) poses[bone] = { ...base[bone]! };
    for (const [at, update] of updates.entries()) {
      if (base && !changed[at]) continue;
      const relative: IAutoMovieRigidTransform["rotation"] = {
        x: 0,
        y: 0,
        z: 0,
        w: 1,
      };
      for (const index of places[at]!)
        relative[coordinates[index]!.axis.axis] = Math.tan(
          Math.max(
            -Math.PI + 1e-12,
            Math.min(Math.PI - 1e-12, parameters[index]!),
          ) / 2,
        );
      const norm: number = Math.hypot(relative.x, relative.y, relative.z, 1);
      poses = update.set(
        poses,
        update.project({
          x: relative.x / norm,
          y: relative.y / norm,
          z: relative.z / norm,
          w: 1 / norm,
        }),
      );
    }
    return poses;
  };
}

/**
 * Admitted articulation trees with unique names in the same candidate pose map.
 */
type IPhysicalTargetForestInput = Omit<
  IAutoMovieSolvePhysicalArticulationTargets.IInput,
  "profile"
> & {
  readonly segments: readonly Pick<IAutoMoviePhysicalSegment, "bone">[];
  readonly joints: readonly IAutoMoviePhysicalJoint[];
};

/**
 * The best finite candidate and its number of attempted bounded updates.
 */
type IPhysicalTargetForestResult =
  IAutoMovieSolvePhysicalArticulationTargets.IResult & {
    readonly iterations: number;
  };

interface ISolvePhysicalTargetForestCoordinate {
  /**
   * The joint's position among the selected joints.
   */
  at: number;
  joint: IAutoMoviePhysicalJoint;
  axis: IAutoMoviePhysicalJointAxis;
}
