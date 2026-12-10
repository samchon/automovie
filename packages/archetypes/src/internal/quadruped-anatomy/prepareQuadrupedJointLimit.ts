import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAngleRange,
  IAutoMovieJointAxes,
  IAutoMovieJointLimitRotation,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeEquineJointLimits } from "../../animals/AutoMovieArchetypeEquineJointLimits";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { readEquineJointLimits } from "../equine-body-placement/readEquineJointLimits";
import { EQUINE_LATERAL } from "../equine-body-placement/EQUINE_LATERAL";
import { UP } from "../world-axes/UP";
import type { IQuadrupedJointSource } from "./IQuadrupedJointSource";
import { QUADRUPED_JOINT_SOURCES } from "./QUADRUPED_JOINT_SOURCES";

/** A clinical axis of a bar's joint. */
type Axis = "flexion" | "abduction" | "twist";

/**
 * Prepare a quadruped bar's joint axes and limit from its rest frame.
 *
 * The axes are the bar's anatomical ones: twist about its own length, the
 * local +Y from its joint to its far end; flexion about the model's lateral
 * axis (+X, the animal's left) made square to the bar, so positive flexion
 * swings the far end of a hanging bar backward; abduction about their cross
 * product. Each source degree of freedom (`QUADRUPED_JOINT_SOURCES`) bounds
 * the clinical axis its own axis lies nearest at rest, with the sign that
 * projection gives, over all the source joints the bar stands for; an axis
 * no source bounds turns freely, the whole circle, as the coarse bar carries
 * turns the source's finer chain shares. An equid's six measured distal
 * joints take their flexion instead from the clinical included angles
 * (`readEquineJointLimits`), converted to the rig's rest by the included angle
 * the bar and its parent make on the side the joint's flexion closes.
 * @param bone The bar.
 * @param frame The bar's rest frame in the model, at its joint.
 * @param parent Its parent's rest frame, or null for the root.
 * @param equid Whether the animal is an equid.
 * @returns The joint's axes in the bar's own frame, and its limit: free for a
 * bar with no measured joint.
 * @throws {RangeError} When two sources bound one axis of the bar.
 */
export function prepareQuadrupedJointLimit(
  bone: AutoMovieArchetypeQuadrupedBody.Bone,
  frame: IAutoMovieTransform,
  parent: IAutoMovieTransform | null,
  equid: boolean,
): { axes: IAutoMovieJointAxes; limit: IAutoMovieJointLimitRotation } {
  const twist: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const lateral: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(frame.rotation),
    EQUINE_LATERAL,
  );
  const flexion: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
    x: lateral.x,
    y: 0,
    z: lateral.z,
  });
  const axes: IAutoMovieJointAxes = {
    flexion,
    abduction: AutoMovieEngineVector3.cross(flexion, twist),
    twist,
  };
  const sources: readonly IQuadrupedJointSource[] | null =
    QUADRUPED_JOINT_SOURCES[bone];
  if (sources === null) return { axes, limit: { type: "free" } };

  // The bar's clinical axes in the model at rest.
  const world: Readonly<Record<Axis, IAutoMovieVector3>> = {
    flexion: AutoMovieEngineQuaternion.rotateVector(frame.rotation, axes.flexion),
    abduction: AutoMovieEngineQuaternion.rotateVector(frame.rotation, axes.abduction),
    twist: AutoMovieEngineQuaternion.rotateVector(frame.rotation, axes.twist),
  };
  const ranges: Partial<Record<Axis, IAutoMovieAngleRange>> = {};
  for (const source of sources) {
    let axis: Axis;
    let sign: number = 1;
    if (typeof source.axis === "string") axis = source.axis;
    else {
      // The source's x forward, y left and z up are the model's +Z, +X and +Y.
      const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
        x: source.axis.y,
        y: source.axis.z,
        z: source.axis.x,
      });
      axis = (["flexion", "abduction", "twist"] as const).reduce(
        (best: Axis, each: Axis): Axis =>
          Math.abs(AutoMovieEngineVector3.dot(along, world[each])) >
          Math.abs(AutoMovieEngineVector3.dot(along, world[best]))
            ? each
            : best,
      );
      sign = Math.sign(AutoMovieEngineVector3.dot(along, world[axis]));
    }
    if (ranges[axis] !== undefined)
      throw new RangeError(`Two sources bound the quadruped ${bone}'s ${axis}`);
    const low: number = source.range[0] * source.count;
    const high: number = source.range[1] * source.count;
    ranges[axis] = circle(sign < 0 ? -high : low, sign < 0 ? -low : high);
  }

  const reference: AutoMovieArchetypeEquineJointLimits.IReference =
    readEquineJointLimits(bone);
  if (equid && reference.limits !== null && parent !== null) {
    // The included angle on the joint's back, from the parent's bar up to this bar down, turning through the back of the limb.
    const toward = (v: IAutoMovieVector3): number =>
      (Math.atan2(-v.z, AutoMovieEngineVector3.dot(v, UP)) * 180) / Math.PI;
    const back: number =
      (((toward(world.twist) -
        toward(
          AutoMovieEngineVector3.scale(
            AutoMovieEngineQuaternion.rotateVector(parent.rotation, twist),
            -1,
          ),
        )) %
        360) +
        360) %
      360;
    const limits: AutoMovieArchetypeEquineJointLimits.ILimits = reference.limits;
    ranges.flexion =
      limits.side === "caudal"
        ? circle(back - limits.extension, back - limits.flexion)
        : circle(limits.flexion - (360 - back), limits.extension - (360 - back));
  }
  return {
    axes,
    limit: {
      type: "clinical",
      constraint: {
        flexion: ranges.flexion ?? circle(-180, 180),
        abduction: ranges.abduction ?? circle(-180, 180),
        twist: ranges.twist ?? circle(-180, 180),
      },
    },
  };

  /** A range within the whole circle a clinical angle takes. */
  function circle(min: number, max: number): IAutoMovieAngleRange {
    return { min: Math.max(-180, min), max: Math.min(180, max) };
  }
}
