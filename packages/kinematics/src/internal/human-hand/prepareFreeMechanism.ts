import {
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionInterval,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import { swingSeconds } from "./swingSeconds";

/**
 * Prepare how a frame that no prop carries moves with its mechanism, from rest to
 * rest over the drive: straight along a slide or a press, about its own normal
 * for a turn, about the stated line for a swing.
 *
 * @param frame The operated frame before the drive, in the world.
 * @param hinge The hinge frame of a swing, its +Y along the line.
 */
export function prepareFreeMechanism(
  mechanism: Extract<IHumanAction.Part, { type: "gripDrive" }>["props"]["mechanism"],
  frame: Frame,
  hinge: Frame | null,
  drive: IAutoMovieMotionInterval,
): IAutoMovieResult<(second: number) => Frame, IAutoMovieCompilerFinding, null> {
  const { share } = Sampling.prepareMinimumJerk();
  const progress = (second: number): number => share((second - drive.start) / (drive.end - drive.start));
  if (mechanism.type === "slide" || mechanism.type === "press") {
    const { type, travel } = mechanism;
    if (typeof travel !== "number") return motionFailure("motion.grip", "affordance",
      typeof travel === "object" ? "to" : travel ?? null,
      "a joint with a travel coordinate", "A free frame has no stop.", ["mechanism", "travel"]);
    if (type === "press" && travel <= 0) return motionFailure("motion.grip", "range", travel, "positive travel",
      "The press must move inward.", ["mechanism", "travel"]);
    const way: Vector = type === "press" ? { x: 0, y: -travel, z: 0 }
      : mechanism.along === "normal" ? { x: 0, y: travel, z: 0 } : { x: travel, y: 0, z: 0 };
    const place = Rigid.preparePoint(frame);
    return { success: true, value: (second) => ({ position: place(V.scale(way, progress(second))), rotation: frame.rotation }) };
  }
  const { angle } = mechanism;
  if (typeof angle !== "number") return motionFailure("motion.grip", "affordance", angle,
    "a joint with a travel coordinate", "A free frame has no stop.", ["mechanism", "angle"]);
  const line: Frame | null = mechanism.type === "swing" ? hinge : frame;
  if (!line) return motionFailure("motion.grip", "reference", mechanism.type, "the line that the leaf swings about",
    "A free frame rides no hinge, so the swing has to state one.", ["mechanism", "hinge"]);
  const axis: Vector = Q.rotateVector(line.rotation, { x: 0, y: 1, z: 0 });
  const arm: Vector = V.subtract(frame.position, line.position);
  // A pull first carries the frame out along its own normal.
  const pull: number = V.dot(Q.rotateVector(frame.rotation, { x: 0, y: 1, z: 0 }), V.cross(axis, arm));
  const normal: boolean = mechanism.type === "swing" && mechanism.toward === "normal";
  if (normal && pull === 0) return motionFailure("motion.grip", "affordance", mechanism.type,
    "a hinge that carries the frame along its normal", "The leaf cannot be pulled this way.", ["mechanism", "toward"]);
  if (mechanism.type === "swing" && mechanism.load) {
    // The hand pushes along its own circle about the line.
    const least: number = swingSeconds(angle, mechanism.load, V.length(V.cross(axis, arm)));
    const seconds: number = drive.end - drive.start;
    if (!(seconds + Number.EPSILON * Math.max(1, drive.end) >= least))
      return motionFailure("motion.grip", "range", seconds, "enough time and torque for the loaded swing",
        "The stroke exceeds the applied force budget.", ["mechanism", "load"]);
  }
  const turn = Q.prepareAxisAngle(axis);
  return { success: true, value(second) {
    const rotation = turn(angle * (normal ? Math.sign(pull) : 1) * progress(second));
    return { position: V.add(line.position, Q.rotateVector(rotation, arm)), rotation: Q.multiply(rotation, frame.rotation) };
  } };
}
