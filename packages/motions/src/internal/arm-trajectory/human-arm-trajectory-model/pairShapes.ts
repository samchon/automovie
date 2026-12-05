import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import type { IContext as IHumanArmTrajectoryModelContext } from "./IContext";

/**
 * The frame's shapes a reading of an arm at a waypoint can name: those any
 * placement reaches, and those of its authored support, which a native
 * encounter may read from the interval's other end.
 * Parameter c: The context.
 * Parameter a: The arm.
 * Parameter k: The waypoint.
 * Returns: The shapes' indices.
 */
export function pairShapes(
  c: Pick<IHumanArmTrajectoryModelContext, "frames" | "reachable" | "material">,
  a: number,
  k: number,
): number[] {
  const support: number = c.material?.parts[a] ?? -1;
  const supports: number[] = c.frames[a]![k]!.shapes.flatMap(
    (
      shape: IAutoMovieMotionHumanArmGeometry.IShape,
      s: number,
    ): number[] => (support >= 0 && shape.part === support ? [s] : []),
  );
  return [...c.reachable[a]![k]!, ...supports];
}
