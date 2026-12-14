import { IAutoMovieSkeleton } from "@automovie/interface";

import type { ITargetContext } from "./ITargetContext";

/**
 * Check that a bone target names a rigged staged actor carrying the bone.
 */
export function validateBoneTarget(
  context: ITargetContext,
  node: string,
  bone: string,
  path: string,
): void {
  if (!context.nodeIds.has(node)) {
    context.out.push(
      "type",
      `${path}.node`,
      `bone target actor "${node}" must be a staged scene node`,
      node,
    );
    return;
  }
  if (context.hasActorContext !== undefined && !context.hasActorContext(node)) {
    context.out.push(
      "type",
      `${path}.node`,
      `staged bone target actor "${node}" has no actor context`,
      node,
    );
    return;
  }
  const rig: IAutoMovieSkeleton | null = context.skeleton(node);
  if (rig === null)
    context.out.push(
      "type",
      `${path}.bone`,
      `staged bone target actor "${node}" has no rig`,
      bone,
    );
  else if (
    !rig.bones.some(
      (entry: IAutoMovieSkeleton["bones"][number]): boolean =>
        entry.bone === bone,
    )
  )
    context.out.push(
      "type",
      `${path}.bone`,
      `bone "${bone}" is not carried by rigged staged actor "${node}"`,
      bone,
    );
}
