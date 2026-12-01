import type {
  IAutoMovieChoosePhysicalSupportFit,
  IAutoMoviePhysicalJoint,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";

/**
 * Chooses an admissible support fit using the existing residual and continuity
 * rules.
 */
export namespace AutoMovieEnginePhysicalSupportFit {
  /**
   * Prepare the choice of one bounded support fit, by its tolerance and the
   * joints compared, among candidates fitted from different seeds.
   *
   * A warm seed keeps temporal continuity but can trap the bounded fit in a
   * poor local solution that it then carries into every later replan; an
   * authored seed restarts from the declared posture each time. Candidates are
   * ranked by the fit's own contract: a fit whose largest residual meets the
   * declared tolerance is admissible. Among admissible fits the one closest to
   * the completed reference, summed squared joint rotation angle, wins, so an
   * equally valid solution never jumps. Without an admissible fit the smallest
   * residual wins. Ties keep the earlier candidate, so callers list the
   * authored-seed fit first.
   */
  export function prepareChoose(
    prepared: Pick<
      IAutoMovieChoosePhysicalSupportFit.IInput<IFit>,
      "tolerance" | "joints"
    >,
  ): <Fit extends IFit>(
    input: Pick<
      IAutoMovieChoosePhysicalSupportFit.IInput<Fit>,
      "candidates" | "reference"
    >,
  ) => Fit {
    const angles: readonly Angle[] = prepared.joints.map(prepareAngle);
    return <Fit extends IFit>(
      input: Pick<
        IAutoMovieChoosePhysicalSupportFit.IInput<Fit>,
        "candidates" | "reference"
      >,
    ): Fit => {
    if (!input.candidates.length)
      throw new Error("Missing physical support fit candidates");
    const scored: IChooseScoredItem<Fit>[] = input.candidates.map(
      (fit: Fit): { fit: Fit; error: number; distance: number } => ({
        fit,
        error: Math.max(0, ...Object.values(fit.residuals)),
        distance: input.reference
          ? angles.reduce(
              (sum: number, angle: Angle): number =>
                sum + angle(fit.targets, input.reference!) ** 2,
              0,
            )
          : 0,
      }),
    );
    const admissible: typeof scored = scored.filter(
      (entry: (typeof scored)[number]): boolean =>
        entry.error <= prepared.tolerance,
    );
    const pool: typeof scored = admissible.length ? admissible : scored;
    return pool.reduce(
      (
        best: (typeof scored)[number],
        entry: (typeof scored)[number],
      ): (typeof scored)[number] =>
        (
          admissible.length
            ? entry.distance < best.distance
            : entry.error < best.error
        )
          ? entry
          : best,
    ).fit;
    };
  }

  /** A fitted support candidate. */
  export interface IFit {
    /** The fitted segment targets by segment, world. */
    targets: Readonly<Record<string, IAutoMovieRigidTransform>>;

    /** Each endpoint's residual by bone, metres. */
    residuals: Readonly<Record<string, number>>;
  }

  interface IChooseScoredItem<
    Fit extends {
      targets: Readonly<Record<string, IAutoMovieRigidTransform>>;
      residuals: Readonly<Record<string, number>>;
    },
  > {
    fit: Fit;
    error: number;
    distance: number;
  }
}

/*
 * The geodesic angle between one joint's relative rotations in two pose records.
 */
type Angle = (
  first: Readonly<Record<string, IAutoMovieRigidTransform>>,
  second: Readonly<Record<string, IAutoMovieRigidTransform>>,
) => number;

/*
 * Prepare one joint's angle between two pose records.
 */
function prepareAngle(joint: IAutoMoviePhysicalJoint): Angle {
  return (
    first: Readonly<Record<string, IAutoMovieRigidTransform>>,
    second: Readonly<Record<string, IAutoMovieRigidTransform>>,
  ): number => {
  const difference: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.multiply(
      AutoMovieEnginePhysics.physicalJointRelativeRotation(first, joint),
      AutoMovieEngineQuaternion.inverse(
        AutoMovieEnginePhysics.physicalJointRelativeRotation(second, joint),
      ),
    );
  return (
    2 *
    Math.atan2(
      Math.hypot(difference.x, difference.y, difference.z),
      Math.abs(difference.w),
    )
  );
  };
}
