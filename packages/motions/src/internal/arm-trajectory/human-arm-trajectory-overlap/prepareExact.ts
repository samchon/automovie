import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";

/**
 * Whether a shape in the arm's way is read exactly as a solid at a
 * waypoint (`IShape.external`, `embedded`): a segment no human body carries
 * that the hand does not rest on there, whose contact the arm's surface
 * probes read (`HumanArmTrajectoryPairs.deepest`). Own-body pairs also keep
 * the probes, along with the part-level reference in `prepareBodyContacts`.
 * Parameter c: The context.
 * Parameter a: The arm.
 * Returns: The preparation by the waypoint, whose reader tells, by a shape's
 * index in the waypoint's frame, whether it is read as a solid.
 */
export function prepareExact(
  c: IHumanArmTrajectoryModelContext,
  a: number,
): (k: number) => (index: number) => boolean {
  const frames: readonly IAutoMovieMotionHumanArmGeometry.IFrame[] =
    c.frames[a]!;
  return (k: number): ((index: number) => boolean) => {
    const frame: IAutoMovieMotionHumanArmGeometry.IFrame = frames[k]!;
    const solid: boolean[] = frame.shapes.map(
      (s: IAutoMovieMotionHumanArmGeometry.IShape): boolean =>
        s.external === true &&
        frame.resting.every((part: number): boolean => part !== s.part),
    );
    return (index: number): boolean => solid[index]!;
  };
}
