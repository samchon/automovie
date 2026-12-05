import {
  AutoMovieEngineEntity,
  AutoMovieEngineTransform,
  type AutoMovieEngineMotionWing,
} from "@automovie/engine";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieEntity,
  IAutoMovieJoint,
  IAutoMovieJointLimitRange,
  IAutoMovieMotionPose,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";
import type { AutoMovieMotionBird } from "../../entity/AutoMovieMotionBird";

/**
 * Prepares independent revolute hinges for the bird's wing channels.
 *
 * Each shoulder must admit the elevation extrema, or zero travel for `glide`
 * and `soar`. A `flapBound` fold hinge must descend from its shoulder and
 * admit the full range from zero to its signed tucked travel. The rig
 * supplies the mirrored axis directions.
 *
 * Call after preparing the wing law. Whole-entity admission and hinge checks
 * run once. The returned reader maps each sampled channel to joint travel.
 */
export function prepareBirdWingJoints<Link extends string>(
  entity: IAutoMovieEntity<Link>,
  wings: AutoMovieMotionBird.IWings<Link>,
):
  | IAutoMovieMotionPreparationSuccess<WingTravels<Link>>
  | AutoMovieMotionBird.IJointRefusal {
  try {
    const { translation: position, rotation } =
      AutoMovieEngineTransform.identity();
    AutoMovieEngineEntity.prepare(entity).pose({
      root: { position, rotation },
      links: {},
      travels: {},
    });
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return refuse("entity.rig", entity.rig.id, error.message);
  }

  const extent: number =
    wings.mode === "glide" || wings.mode === "soar" ? 0 : wings.amplitude / 2;
  const drives: IWingDrive<Link>[] = [];
  for (const side of ["left", "right"] as const) {
    const shoulder: Link = wings.shoulders[side];
    drives.push({
      axis: `wings.shoulders.${side}`,
      link: shoulder,
      channel: "elevation",
      scale: 1,
      minimum: -extent,
      maximum: extent,
    });
    if (wings.mode !== "flapBound") continue;
    const axis: string = `wings.folds.${side}`;
    const fold: AutoMovieMotionBird.IFoldHinge<Link> | undefined =
      wings.folds?.[side];
    if (fold === undefined)
      return refuse(axis, fold, "Name the wing's fold hinge and tucked travel.");
    if (fold.folded === 0 || Math.abs(fold.folded) > 180)
      return refuse(
        `${axis}.folded`,
        fold.folded,
        "Give nonzero signed tucked travel within 180 degrees.",
      );
    drives.push({
      axis,
      link: fold.link,
      channel: "fold",
      scale: fold.folded,
      minimum: Math.min(0, fold.folded),
      maximum: Math.max(0, fold.folded),
      shoulder,
    });
  }

  function bone(link: Link): IAutoMovieArticulatedRig.IBone<Link> | undefined {
    return entity.rig.bones.find((candidate) => candidate.bone === link);
  }

  for (const [index, drive] of drives.entries()) {
    const link: IAutoMovieArticulatedRig.IBone<Link> | undefined = bone(
      drive.link,
    );
    const joint: IAutoMovieJoint | undefined = link?.joint;
    if (
      link === undefined ||
      link.parent === null ||
      joint?.type !== "revolute"
    )
      return refuse(drive.axis, drive.link, "Name a wing's revolute hinge.");
    if (drives.findIndex(({ link }) => link === drive.link) !== index)
      return refuse(
        drive.axis,
        drive.link,
        "Use a different hinge for each binding.",
      );
    if (
      joint.coupling !== undefined ||
      joint.interlock !== undefined ||
      entity.rig.bones.some(
        ({ joint }): boolean =>
          joint.type !== "fixed" &&
          joint.type !== "spherical" &&
          (joint.coupling?.leader === drive.link ||
            joint.interlock?.by === drive.link),
      )
    )
      return refuse(
        drive.axis,
        drive.link,
        "Use a hinge independent of rig couplings and interlocks.",
      );
    if (drive.shoulder !== undefined) {
      let parent: Link | null = link.parent;
      while (parent !== null && parent !== drive.shoulder)
        parent = bone(parent)!.parent;
      if (parent === null)
        return refuse(
          drive.axis,
          drive.link,
          "Use a fold hinge below its shoulder.",
        );
    }
    const { min, max }: IAutoMovieJointLimitRange = joint.limit;
    if (drive.minimum < min || drive.maximum > max)
      return refuse(
        drive.axis,
        drive.minimum < min ? drive.minimum : drive.maximum,
        "Fit the wing travel inside the hinge range.",
        { type: "range", minimum: min, maximum: max, unit: "deg" },
      );
  }

  return {
    success: true,
    value: (
      state: AutoMovieEngineMotionWing.IState,
    ): IAutoMovieMotionPose<Link>["travels"] => {
      const travels: Partial<Record<Link, number>> = {};
      for (const { link, channel, scale } of drives)
        travels[link] = state[channel] * scale;
      return travels;
    },
  };
}

/** A joint named by the binding and the wing channel it reads. */
interface IWingDrive<Link extends string> {
  axis: string;
  link: Link;
  channel: "elevation" | "fold";
  scale: number;
  minimum: number;
  maximum: number;
  shoulder?: Link;
}

type WingTravels<Link extends string> = (
  state: AutoMovieEngineMotionWing.IState,
) => IAutoMovieMotionPose<Link>["travels"];

/** Report the input that prevents the rig from showing the wing law. */
function refuse(
  axis: string,
  value: unknown,
  fix: string,
  feasible: IAutoMovieMotionTrajectory.IRange | null = null,
): AutoMovieMotionBird.IJointRefusal {
  return { success: false, type: "wing-joint", axis, value, feasible, fix };
}
