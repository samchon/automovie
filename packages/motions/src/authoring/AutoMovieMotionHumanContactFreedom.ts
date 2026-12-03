import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanContactFreedom } from "../compose/internal/prepareHumanContactFreedom";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { humanContactFreedomAxis } from "../posture/internal/humanContactFreedomAxis";
import { prepareHumanContactFreedomHeld } from "../posture/internal/prepareHumanContactFreedomHeld";
import { prepareHumanContactFreedomMirrored } from "../posture/internal/prepareHumanContactFreedomMirrored";
import { prepareHumanContactFreedomPoint } from "../posture/internal/prepareHumanContactFreedomPoint";
import { humanContactFreedomResidual } from "../posture/internal/humanContactFreedomResidual";

/** Resolve and project the turns and slides of a limb's held contact. */
export namespace AutoMovieMotionHumanContactFreedom {
  /** The turn available to a limb fit, in the limb's rest frame. */
  export interface ITurnAxis extends IAutoMovieMotionContactFreedom.ITurn {
    /** The unit axis the fit turns about. */
    axis: IAutoMovieVector3;

    /** The preferred starting turn, degrees. Zero when absent. */
    start?: number;
  }

  /** One contact freedom in the limb's rest frame, at action-local seconds. */
  export type Read = (
    t: number,
    contact: IAutoMovieVector3,
    hand: IAutoMovieQuaternion,
  ) => IAutoMovieMotionContactFreedom | undefined;

  /**
   * Resolve a named slab normal or sliding run into the limb's rest frame.
   *
   * A path becomes a cylinder. Its slide reaches both ends from the nearest
   * point on the run to the contact. A named slab keeps its spin range and
   * preference. Other freedoms pass through.
   *
   * The reader takes the action second, the world contact point in metres,
   * and the world rotation of the limb. The frame follows
   * `AutoMovieMotionHumanFrame.prepareAt` binding and refusal semantics.
   * A literal world frame fixes its world direction in preparation. A moving
   * frame supplies its direction once per read before conversion to the limb.
   */
  export function prepareAt(
    context: IAutoMovieMotionHumanActionContext,
    freedom?: IAutoMovieMotionContactFreedom,
  ): Read {
    return prepareHumanContactFreedom(context, freedom);
  }

  /**
   * Prepare the rotation that results from the limb taking its free turns.
   *
   * Read with the site's and the limb's world rotations. Freedom axes and
   * bounds prepare once. A sample evaluates only the variant's free turns.
   * The solver uses swing–twist decomposition (Dobrowolski 2015, arXiv:1506.05481).
   * The projection API follows OMPL `Constraint::project` (`8aac764`,
   * `src/ompl/base/Constraint.h`).
   *
   * @throws {AutoMovieMotionHumanRefusal} Resolve a named slab or path first.
   */
  export function prepareRotation(
    freedom?: IAutoMovieMotionContactFreedom,
  ): (
    asked: IAutoMovieQuaternion,
    hand: IAutoMovieQuaternion,
  ) => IAutoMovieQuaternion {
    requireResolved(freedom);
    return prepareHumanContactFreedomHeld(freedom);
  }

  /**
   * Prepare the held point after the limb takes its slide or roll.
   *
   * The site and read contact are in world metres. Read with the limb's
   * world contact and rotation. The site's geometry prepares once. With
   * no site rotation or no translation freedom, each read returns the site.
   *
   * @throws {AutoMovieMotionHumanRefusal} Resolve a named slab or path first.
   */
  export function preparePoint(
    site: IAutoMovieVector3,
    asked: IAutoMovieQuaternion | undefined,
    freedom?: IAutoMovieMotionContactFreedom,
  ): (
    contact: IAutoMovieVector3,
    hand: IAutoMovieQuaternion,
  ) => IAutoMovieVector3 {
    requireResolved(freedom);
    return prepareHumanContactFreedomPoint(site, asked, freedom);
  }

  /**
   * Read a limb fit's free turn axis and bounds in degrees.
   *
   * Returns undefined for a fixed or absent freedom. A slab's bias is the
   * initial turn. Compare Jolt `SwingTwistConstraint`'s constraint frame and
   * twist limit getters (`7f019b7`, `Jolt/Physics/Constraints/SwingTwistConstraint.h`).
   *
   * @throws {AutoMovieMotionHumanRefusal} Resolve a named slab or path first.
   */
  export function turnAxis(
    freedom?: IAutoMovieMotionContactFreedom,
  ): ITurnAxis | undefined {
    requireResolved(freedom);
    return humanContactFreedomAxis(freedom);
  }

  /**
   * Read the limb-frame unit axes along which the fit linearizes rotation error.
   *
   * Undefined means every axis for a fixed or absent freedom. An empty list
   * means no fixed residual axis, as for a cone with bounded swing.
   *
   * @throws {AutoMovieMotionHumanRefusal} Resolve a named slab or path first.
   */
  export function residualAxes(
    freedom?: IAutoMovieMotionContactFreedom,
  ): readonly IAutoMovieVector3[] | undefined {
    requireResolved(freedom);
    return humanContactFreedomResidual(freedom);
  }

  /**
   * Prepare reflection by the direction transform of the mirrored limb.
   *
   * A read reflects the freedom's limb-frame directions, reverses signed
   * turn bounds and negates the slab bias. Cone inclinations keep their bounds.
   *
   * @throws {AutoMovieMotionHumanRefusal} The reader needs a resolved freedom.
   */
  export function prepareMirror(
    flip: (direction: IAutoMovieVector3) => IAutoMovieVector3,
  ): (
    freedom: IAutoMovieMotionContactFreedom,
  ) => IAutoMovieMotionContactFreedom {
    const mirror: ReturnType<typeof prepareHumanContactFreedomMirrored> =
      prepareHumanContactFreedomMirrored(flip);
    return (
      freedom: IAutoMovieMotionContactFreedom,
    ): IAutoMovieMotionContactFreedom => {
      requireResolved(freedom);
      return mirror(freedom);
    };
  }
}

/** Require directions and slide limits in the limb's rest frame. */
function requireResolved(
  freedom: IAutoMovieMotionContactFreedom | undefined,
): void {
  if (
    freedom?.type === "path" ||
    (freedom?.type === "slab" && freedom.of !== undefined)
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: freedom.type === "path" ? "freedom.along" : "freedom.of",
      value: freedom.type === "path" ? freedom.along : freedom.of,
      reason: "this contact freedom needs its frame resolved in the limb",
      fix: "resolve the freedom with AutoMovieMotionHumanContactFreedom.prepareAt",
    });
}
