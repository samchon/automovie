import type { IAutoMovieShotContractSubjectReader } from "@automovie/interface";
import {
  IAutoMoviePose,
  IAutoMovieSceneNode,
  IAutoMovieShotPredicate,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The scalar a predicate compares; throws when a reference does not resolve.
 */
export function measure(
  reader: IAutoMovieShotContractSubjectReader,
  predicate: IAutoMovieShotPredicate,
  time: number,
): number {
  if (predicate.kind === "position")
    return reader.spatialAt(predicate.subject, time)[predicate.axis];
  if (predicate.kind === "distance") {
    const from: IAutoMovieVector3 = reader.spatialAt(predicate.from, time);
    const to: IAutoMovieVector3 = reader.spatialAt(predicate.to, time);
    return Math.hypot(from.x - to.x, from.y - to.y, from.z - to.z);
  }
  const node: IAutoMovieSceneNode | undefined = reader.node(predicate.actor);
  if (node === undefined)
    throw new Error(`node "${predicate.actor}" is absent`);
  const rig: IAutoMovieSkeleton | null = reader.skeleton(node);
  if (
    rig === null ||
    rig.bones.some(
      (bone: IAutoMovieSkeleton["bones"][number]): boolean =>
        bone.bone === predicate.bone,
    ) === false
  )
    throw new Error(
      `node "${predicate.actor}" has no bone "${predicate.bone}"`,
    );
  const pose: IAutoMoviePose = reader.poseAt(node, time);
  const joint: IAutoMoviePose["joints"][number] | undefined = pose.joints.find(
    (item: IAutoMoviePose["joints"][number]): boolean =>
      item.bone === predicate.bone,
  );
  return joint?.[predicate.axis] ?? 0;
}
