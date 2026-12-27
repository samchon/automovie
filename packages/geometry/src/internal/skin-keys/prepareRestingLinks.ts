import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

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
  return (posed) => {
    const read = prepareRelative(bone(posed[first]!));
    return others.every((index, k) => {
      const { position, rotation } = read(bone(posed[index]!));
      const at: IAutoMovieRigidTransform = own[k]!;
      return Math.abs(position.x - at.position.x) <= ROUNDING &&
        Math.abs(position.y - at.position.y) <= ROUNDING &&
        Math.abs(position.z - at.position.z) <= ROUNDING &&
        isSameTurn(rotation, at.rotation);
    });
  };
}

/** Two quaternions of opposite sign are one turn. */
function isSameTurn(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): boolean {
  const sign: number = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w < 0
    ? -1
    : 1;
  return Math.abs(a.x - sign * b.x) <= ROUNDING &&
    Math.abs(a.y - sign * b.y) <= ROUNDING &&
    Math.abs(a.z - sign * b.z) <= ROUNDING &&
    Math.abs(a.w - sign * b.w) <= ROUNDING;
}

/**
 * In metres and in the parts of a unit quaternion. A chain of many links some metres
 * from the origin rounds by less, and nothing that is drawn shows it.
 */
const ROUNDING: number = 1e-12;
