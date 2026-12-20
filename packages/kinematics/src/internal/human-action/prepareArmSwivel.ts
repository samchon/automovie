import type {
  IAutoMoviePose as Pose,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieSeededChainFit,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

interface IEntry {
  readonly pose: Pose;
  readonly aim: Vector;
  readonly bend: Vector;
  readonly rotation: Rotation;
  readonly answer: IAutoMovieSeededChainFit;
}

function same(a: Vector, b: Vector): boolean {
  return Object.is(a.x, b.x) && Object.is(a.y, b.y) && Object.is(a.z, b.z);
}

function turn(a: Rotation, b: Rotation): boolean {
  return same(a, b) && Object.is(a.w, b.w);
}

function matches(a: Pose, b: Pose): boolean {
  if (a.skeleton !== b.skeleton || a.joints.length !== b.joints.length) return false;
  if (a.root && b.root) {
    if (!same(a.root.translation, b.root.translation) || !turn(a.root.rotation, b.root.rotation) ||
        !same(a.root.scale, b.root.scale)) return false;
  } else if (a.root !== b.root) return false;
  return a.joints.every((joint, i) => {
    const other = b.joints[i]!;
    return joint.bone === other.bone && Object.is(joint.flexion, other.flexion) &&
      Object.is(joint.abduction, other.abduction) && Object.is(joint.twist, other.twist);
  });
}

/**
 * One rig and arm per reader. The solver reads the model-space chain,
 * whose FK is determined by the input pose. Keep the two placements a
 * boundary read alternates between. Recheck FK and limits on every visit.
 */
export function prepareArmSwivel() {
  const entries: IEntry[] = [];
  return (pose: Pose, aim: Vector, bend: Vector, rotation: Rotation, solve: () => IAutoMovieSeededChainFit) => {
    const reusable = pose.helpers === undefined && pose.compression === undefined;
    if (reusable) for (const entry of entries)
      if (same(aim, entry.aim) && same(bend, entry.bend) && turn(rotation, entry.rotation) && matches(pose, entry.pose))
        return { ...structuredClone(entry.answer), admit() {} };
    const answer = solve();
    return { ...answer, admit() {
      if (!reusable) return;
      if (entries.length === 2) entries.shift();
      entries.push(structuredClone({ pose, aim, bend, rotation, answer }));
    } };
  };
}
