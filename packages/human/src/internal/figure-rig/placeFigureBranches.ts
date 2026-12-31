import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieRigJoint,
  IAutoMovieRigSolidMesh,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { extendFigureRig } from "./extendFigureRig";

/**
 * Place each attached carrier once, parents first, keeping its local drawing.
 *
 * A prepared skin supplies the actual child frames in its native rest pose.
 * A neutral wearer or polygon drawing supplies only the original carriers.
 * Compose a local joint only when its world frame has not already been laid.
 */
export function placeFigureBranches(
  { rig, surfaces }: ReturnType<typeof extendFigureRig>,
  frames: Map<string, IAutoMovieRigidTransform>,
): IPlaced[] {
  const placed: IPlaced[] = [];
  for (const joint of rig.joints ?? []) {
    const { child, parent } = joint;
    const shapes = surfaces.get(child);
    if (!shapes) continue;
    let frame: IAutoMovieRigidTransform | undefined = frames.get(child);
    if (frame === undefined) {
      frame = AutoMovieGeometryRigidTransform.prepareCompose(frames.get(parent)!)(joint.frame);
      frames.set(child, frame);
    }
    placed.push({ bone: child, frame, joint, surfaces: shapes });
  }
  return placed;
}

interface IPlaced {
  readonly bone: string;
  readonly frame: IAutoMovieRigidTransform;
  readonly joint: IAutoMovieRigJoint;
  readonly surfaces: readonly IAutoMovieRigSolidMesh[];
}
