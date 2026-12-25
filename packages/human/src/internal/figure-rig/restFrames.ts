import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieRigJoint,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * Place each link of a figure from its root while every coordinate is 0, so that the arms hang.
 *
 * The root has no entry, since no joint leads to it and its own frame is the figure's.
 *
 * @param joints The joints of the figure, parents first.
 */
export function restFrames(
  joints: readonly Pick<IAutoMovieRigJoint, "parent" | "child" | "frame">[],
): ReadonlyMap<string, IAutoMovieRigidTransform> {
  const frames: Map<string, IAutoMovieRigidTransform> = new Map();
  for (const { parent, child, frame } of joints) {
    const carrier: IAutoMovieRigidTransform | undefined = frames.get(parent);
    frames.set(
      child,
      carrier === undefined
        ? frame
        : AutoMovieGeometryRigidTransform.prepareCompose(carrier)(frame),
    );
  }
  return frames;
}
