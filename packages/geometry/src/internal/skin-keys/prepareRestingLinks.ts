import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { bone } from "../rigid-transforms/rigidTransform/bone";
import { prepareRelative } from "../rigid-transforms/rigidTransform/prepareRelative";

/**
 * Prepare the question whether some links stand to each other as at rest, wherever
 * they stand together.
 *
 * @param rest Every link at rest.
 * @param names The links that count. One of them that is not in the rest is passed over.
 * @returns The answer for a pose, whose links have the order of the rest.
 */
export function prepareRestingLinks(
  rest: readonly IAutoMovieResolvedBone[],
  names: Iterable<string>,
): (posed: readonly IAutoMovieResolvedBone[]) => boolean {
  const asked: ReadonlySet<string> = new Set(names);
  const [first, ...others]: readonly number[] = rest.flatMap((link, index) =>
    asked.has(link.bone) ? [index] : [],
  );
  if (first === undefined) return () => true;
  const seen = prepareRelative(bone(rest[first]!));
  const own: readonly IAutoMovieRigidTransform[] = others.map((index) =>
    seen(bone(rest[index]!)),
  );
  const restReach: number = reachOf(rest);
  return (posed) => {
    const read = prepareRelative(bone(posed[first]!));
    // A difference of two places carries the rounding of both, which grows with their size.
    const near: number = weldDistance(Math.max(restReach, reachOf(posed)));
    return others.every((index, k) => {
      const { position, rotation } = read(bone(posed[index]!));
      const at: IAutoMovieRigidTransform = own[k]!;
      return Math.abs(position.x - at.position.x) <= near &&
        Math.abs(position.y - at.position.y) <= near &&
        Math.abs(position.z - at.position.z) <= near &&
        isSameTurn(rotation, at.rotation);
    });
  };

  /** The largest coordinate of the links that count. */
  function reachOf(links: readonly IAutoMovieResolvedBone[]): number {
    let reach: number = 0;
    for (const index of [first!, ...others]) {
      const { x, y, z } = bone(links[index]!).position;
      reach = Math.max(reach, Math.abs(x), Math.abs(y), Math.abs(z));
    }
    return reach;
  }
}

/** Two quaternions of opposite sign are one turn. */
function isSameTurn(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): boolean {
  const sign: number = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w < 0
    ? -1
    : 1;
  return Math.abs(a.x - sign * b.x) <= SAME_TURN &&
    Math.abs(a.y - sign * b.y) <= SAME_TURN &&
    Math.abs(a.z - sign * b.z) <= SAME_TURN &&
    Math.abs(a.w - sign * b.w) <= SAME_TURN;
}

/** The parts of a unit quaternion reach one at most. */
const SAME_TURN: number = weldDistance(1);
