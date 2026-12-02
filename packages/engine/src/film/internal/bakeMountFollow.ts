import type {
  IAutoMovieStagedSet,
  IAutoMovieViolationCollector,
} from "@automovie/interface";
import { IAutoMovieBone, IAutoMovieSceneNode, IAutoMovieSkeleton } from "@automovie/interface";
import { AutoMovieEngineHumanoidJointAxes } from "../../kinematics/AutoMovieEngineHumanoidJointAxes";
import { compilePreparedAttach } from "./compilePreparedAttach";
import type { ICoupleContext } from "./ICoupleContext";

/*
 * Bake one persistent staged mount (#674): the rider descends through
 * compileAttach over the whole shot. Staging validated that the parent
 * is a placed actor; the parent's rig and the saddle bone are validated here.
 */
export function bakeMountFollow(
  mount: IAutoMovieStagedSet.IMount,
  context: ICoupleContext,
  out: IAutoMovieViolationCollector,
): void {
  const parent: string = mount.binding.parent;
  const parentRig: IAutoMovieSkeleton | null = context.skeleton(parent);
  if (parentRig === null) {
    out.push(
      "type",
      "$staged.mounts",
      `mount rider "${mount.node}" rides "${parent}", which must be a rigged node to carry a saddle bone`,
      parent,
    );
    return;
  }
  if (
    !parentRig.bones.some(
      (b: IAutoMovieBone): boolean => b.bone === mount.binding.bone,
    )
  ) {
    out.push(
      "type",
      "$staged.mounts",
      `mount bone "${mount.binding.bone}" is not on ${parent}'s skeleton`,
      mount.binding.bone,
    );
    return;
  }
  context.keep(
    mount.node,
    compilePreparedAttach(context, {
      child: mount.node,
      bone: mount.binding.bone,
      parentTransform: context.nodes.find(
        (node: IAutoMovieSceneNode): boolean => node.id === parent,
      )!.transform,
      parentTransformAt: context.parentPathOf(parent),
      parentSkeleton: parentRig,
      parentMotion: context.motions[parent],
      start: 0,
      duration: context.duration,
      shotDuration: context.duration,
      jointAxes:
        context.jointAxes?.(parent) ?? AutoMovieEngineHumanoidJointAxes,
      restFrames: context.restFrames?.(parent),
    }),
  );
}
