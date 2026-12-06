import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMovieResolvePhysicalSupportRedundancy,
  IAutoMovieRigidTransform,
  IAutoMovieSingularDecomposition,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  preparePhysicalJointRelativeRotation,
} from "../physical-joint-targets/preparePhysicalJointRelativeRotation";
import {
  prepareProjectPhysicalJointRotation,
} from "../physical-joint-targets/prepareProjectPhysicalJointRotation";
import {
  prepareSetPhysicalTargetJointRotation,
} from "../physical-joint-targets/prepareSetPhysicalTargetJointRotation";
import {
  preparePhysicalSupportPoint,
} from "../physical-shape-reads/preparePhysicalSupportPoint";
import type {
  IResolvePhysicalSupportRedundancyCoordinate,
} from "./IResolvePhysicalSupportRedundancyCoordinate";
import type {
  IResolvePhysicalSupportRedundancyEffect,
} from "./IResolvePhysicalSupportRedundancyEffect";
import type {
  IResolvePhysicalSupportRedundancyJoint,
} from "./IResolvePhysicalSupportRedundancyJoint";
import type {
  IResolvePhysicalSupportRedundancyLimb,
} from "./IResolvePhysicalSupportRedundancyLimb";
import type {
  IResolvePhysicalSupportRedundancyProbe,
} from "./IResolvePhysicalSupportRedundancyProbe";
import type {
  IResolvePhysicalSupportRedundancyRebuild,
} from "./IResolvePhysicalSupportRedundancyRebuild";
import { prepareAngle } from "./prepareAngle";
import { PHYSICAL_SINGULAR_BUDGET } from "../physical-singular-budget/PHYSICAL_SINGULAR_BUDGET";
import { decomposeSingularMatrix } from "../dense-linear-algebra/matrixReduction";
import { normalize } from "../rotation/quaternion";

export function prepareResolvePhysicalSupportRedundancy(
  fixed: Omit<
    IAutoMovieResolvePhysicalSupportRedundancy.IInput,
    "seed" | "authored"
  >,
): (
  input: Pick<
    IAutoMovieResolvePhysicalSupportRedundancy.IInput,
    "seed" | "authored"
  >,
) => Record<string, IAutoMovieRigidTransform> {
  /*
   * Return a warm support seed's redundant coordinates to the authored posture.
   *
   * A warm seed keeps the previous fit's task-space choice, such as which way a
   * near-straight chain bends. The support task constrains only each endpoint and
   * its planted floor witnesses, so a coordinate change in that task's null space
   * (a limb swivel or patch yaw) has no restoring term in the least-squares fit,
   * whose steps never leave the row space. Carried forward from step to step,
   * such a change accumulates under root sway. This applies Liégeois's redundancy
   * resolution once to the seed: the coordinate difference to the admitted
   * authored posture is split along the right singular directions of the
   * support-task Jacobian. Directions are returned to authored from the smallest
   * linearized task effect upward while the root-sum-square of those effects
   * stays within the fit's own residual tolerance; the remaining directions keep
   * the warm task-space choice. The null space therefore always returns, and a
   * near-singular row (whose singular value is small but whose task effect is
   * second order) does not hold a first-order posture offset. The subsequent
   * bounded fit corrects the task within the same tolerance.
   *
   * Coordinates are the native independent twist coordinates θ = 2 atan(q_axis /
   * w) owned by projectPhysicalJointRotation. The Jacobian uses central
   * differences with the error-optimal step ε^(1/3); its truncation and rounding
   * noise is of relative order ε^(2/3), far below the tolerance budget, so
   * numerically null directions always return. ROM projection follows the
   * update.
   */
  if (fixed.tolerance <= 0)
    return (): Record<string, IAutoMovieRigidTransform> => {
    throw new Error("Invalid support redundancy tolerance");
  };
  const coordinates: IResolvePhysicalSupportRedundancyCoordinate[] = [];
  for (const [at, joint] of fixed.joints.entries()) {
    if (!fixed.selected.includes(joint.child)) continue;
    for (const axis of joint.axes)
      if (axis.maximum > axis.minimum) coordinates.push({ at, joint, axis });
  }
  if (!coordinates.length)
    return ({ seed }): Record<string, IAutoMovieRigidTransform> => ({
      ...seed,
    });
  if (coordinates.length > 64)
    return (): Record<string, IAutoMovieRigidTransform> => {
    throw new Error("Support redundancy coordinate budget exceeded");
  };
  const limbs: readonly IResolvePhysicalSupportRedundancyLimb[] =
    fixed.pattern.limbs.map((limb): IResolvePhysicalSupportRedundancyLimb => ({
      bone: limb.bone,
      point: preparePhysicalSupportPoint(
        limb.localPoint,
      ),
      witnesses: (fixed.planted.includes(limb.bone)
        ? (limb.floorPoints ?? [])
        : []
      ).map((witness) => ({
        bone: witness.bone,
        point: preparePhysicalSupportPoint(
          witness.localPoint,
        ),
      })),
    }));
  const counts: readonly number[] = limbs.map(
    ({ witnesses }): number => 3 + witnesses.length,
  );
  const offsets: readonly number[] = counts.map((_, at): number =>
    counts.slice(0, at).reduce((sum, count) => sum + count, 0),
  );
  const total: number = counts.reduce((sum, count) => sum + count, 0);
  function prepareJoint(
    at: number,
  ): IResolvePhysicalSupportRedundancyJoint {
    const joint: IAutoMoviePhysicalJoint = fixed.joints[at]!;
    const descendants: readonly string[] = fixed.descendants[at]!;
    function prepareTangent(
      name: IAutoMoviePhysicalJointAxis["axis"],
    ): (values: readonly number[]) => number {
      const axis: IAutoMoviePhysicalJointAxis | undefined = joint.axes
        .filter((candidate): boolean => candidate.axis === name)
        .at(-1);
      if (axis === undefined) return () => 0;
      const index: number = coordinates.findIndex(
        (coordinate): boolean =>
          coordinate.joint === joint && coordinate.axis === axis,
      );
      const locked: number = Math.tan(axis.minimum / 2);
      return index < 0
        ? () => locked
        : (values) => Math.tan(values[index]! / 2);
    }
    const x: (values: readonly number[]) => number = prepareTangent("x");
    const y: (values: readonly number[]) => number = prepareTangent("y");
    const z: (values: readonly number[]) => number = prepareTangent("z");
    return {
      relative:
        preparePhysicalJointRelativeRotation(joint),
      project:
        prepareProjectPhysicalJointRotation(joint),
      set: prepareSetPhysicalTargetJointRotation(
        joint,
        descendants,
      ),
      // Whether a probe of the joint moves a limb's endpoint or witness.
      touched: limbs.map(
        (limb): boolean =>
          descendants.includes(limb.bone) ||
          limb.witnesses.some((point): boolean =>
            descendants.includes(point.bone),
          ),
      ),
      rotation: (values) =>
        normalize({
          x: x(values),
          y: y(values),
          z: z(values),
          w: 1,
        }),
    };
  }
  const probed: readonly IResolvePhysicalSupportRedundancyProbe[] =
    coordinates.map(
      ({ at, axis }): IResolvePhysicalSupportRedundancyProbe => ({
        joint: prepareJoint(at),
        angle: prepareAngle(axis),
      }),
    );
  const rebuilt: readonly IResolvePhysicalSupportRedundancyRebuild[] =
    fixed.joints.flatMap(
      (_, at): IResolvePhysicalSupportRedundancyRebuild[] => {
        const indices: number[] = coordinates.flatMap(
          (coordinate, index): number[] =>
            coordinate.at === at ? [index] : [],
        );
        return indices.length
          ? [{ joint: probed[indices[0]!]!.joint, indices }]
          : [];
      },
    );
  function limbRows(
    poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
    limb: IResolvePhysicalSupportRedundancyLimb,
  ): number[] {
    const endpoint: IAutoMovieVector3 = limb.point(poses[limb.bone]!);
    return [
      endpoint.x,
      endpoint.y,
      endpoint.z,
      ...limb.witnesses.map(
        ({ bone, point }): number => point(poses[bone]!).y,
      ),
    ];
  }
  return (
    input: Pick<
      IAutoMovieResolvePhysicalSupportRedundancy.IInput,
      "seed" | "authored"
    >,
  ): Record<string, IAutoMovieRigidTransform> => {
  // Admitted coordinates of the warm seed and of the authored anchor.
    const seed: number[] = probed.map(({ joint, angle }): number =>
      angle(joint.project(joint.relative(input.seed))),
    );
    const authored: number[] = probed.map(({ joint, angle }): number =>
      angle(joint.project(joint.relative(input.authored))),
    );
    function build(
    index: number,
    delta: number,
  ): Record<string, IAutoMovieRigidTransform> {
      const values: number[] = [...seed];
      values[index] = values[index]! + delta;
      const { joint } = probed[index]!;
      return joint.set(input.seed, joint.rotation(values));
    }
    const difference: number[] = authored.map(
      (value: number, index: number): number => value - seed[index]!,
    );
    if (difference.every((value: number): boolean => value === 0))
    return { ...input.seed };

  // Central-difference support-task Jacobian at the seed, one column per
  // coordinate. A probe moves only its joint's descendants, so a limb whose
  // endpoint and floor witnesses lie outside them reads the same poses in both
  // probes and its rows' differences are exactly zero: only the limbs the
  // probe moves are evaluated, the rest left at that zero.
    const step: number = Math.cbrt(Number.EPSILON);
    const columns: number[][] = probed.map(
    ({ joint: { touched } }, index: number): number[] => {
      const column: number[] = new Array<number>(total).fill(0);
      const plus: Record<string, IAutoMovieRigidTransform> = build(
        index,
        step,
      );
      const minus: Record<string, IAutoMovieRigidTransform> = build(
        index,
        -step,
      );
      for (const [at, limb] of limbs.entries()) {
        if (!touched[at]) continue;
        const high: number[] = limbRows(plus, limb);
        const low: number[] = limbRows(minus, limb);
        for (let row: number = 0; row < high.length; row++)
          column[offsets[at]! + row] = (high[row]! - low[row]!) / (2 * step);
      }
      return column;
    },
  );
    const design: number[][] = Array.from(
      { length: total },
      (_: unknown, row: number): number[] =>
        columns.map((column: number[]): number => column[row]!),
    );
    const decomposition: IAutoMovieSingularDecomposition =
    decomposeSingularMatrix(
      design,
      PHYSICAL_SINGULAR_BUDGET,
    );
  // Each right singular direction k moves the linearized task by
  // sigma_k * |v_k . d| along an orthonormal left direction, so returning a
  // set of directions moves it by the root-sum-square of their effects.
  // Return the cheapest directions first while that stays within the fit's
  // own residual tolerance; numerical-null directions cost nothing.
    const effects: IResolvePhysicalSupportRedundancyEffect[] =
    decomposition.singularValues.map(
      (
        singular: number,
        column: number,
      ): { column: number; projection: number; effect: number } => {
        const projection: number = decomposition.rightColumns[column]!.reduce(
          (sum: number, component: number, index: number): number =>
            sum + component * difference[index]!,
          0,
        );
        return { column, projection, effect: Math.abs(singular * projection) };
      },
    );
    effects.sort(
    (a: (typeof effects)[number], b: (typeof effects)[number]): number =>
      a.effect - b.effect || a.column - b.column,
  );
    let spent: number = 0;
    const update: number[] = [...difference];
    for (const entry of effects) {
      const cost: number = Math.hypot(spent, entry.effect);
      if (cost <= fixed.tolerance) {
        spent = cost;
        continue;
      }

    // This and every costlier direction keep the warm task-space choice.
      const basis: number[] = decomposition.rightColumns[entry.column]!;
      for (let index: number = 0; index < update.length; index++)
      update[index] = update[index]! - basis[index]! * entry.projection;
      spent = Infinity;
    }
    const values: number[] = seed.map(
      (value: number, index: number): number => value + update[index]!,
    );

  // Rebuild changed joints parent-first; the ROM projection admits each result.
    let result: Record<string, IAutoMovieRigidTransform> = {
      ...input.seed,
    };
    for (const { joint, indices } of rebuilt)
    if (indices.some((index): boolean => update[index] !== 0))
      result = joint.set(result, joint.project(joint.rotation(values)));
    return result;
  };
}
