import type {
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { inverse, multiply, rotateVector } from "../rotation/quaternion";
import { smoothstep } from "../unit-step/smoothstep";
import { prepareBoneRotation } from "./prepareBoneRotation";

/**
 * Prepare how far a pose brings each fold of a skin in, from 0 below its onset to 1.
 *
 * The swing that has bent farthest from rest decides. This reads the links alone and no vertex.
 *
 * @returns The reader. It writes one gain per fold, in their order, and returns how many are not zero.
 */
export function prepareSkinFoldGains(
  folds: IAutoMovieMeshSkinCorrectives["folds"],
  rest: readonly IAutoMovieResolvedBone[],
): (posed: readonly IAutoMovieResolvedBone[], gains: Float64Array) => number {
  const restIndexByName: ReadonlyMap<string, number> = new Map(
    rest.map((entry, index): readonly [string, number] => [entry.bone, index]),
  );
  const swingsOf: readonly (readonly IIndexedSwing[])[] = folds.map(({ swings }) =>
    swings.map((swing): IIndexedSwing => {
      const boneIndex: number = indexOf(swing.bone);
      const parentIndex: number = indexOf(swing.parent);
      const restDirection: IAutoMovieVector3 = rotateVector(
        multiply(inverse(rest[parentIndex]!.worldRotation), rest[boneIndex]!.worldRotation),
        swing.axis,
      );
      return { swing, boneIndex, parentIndex, restDirection };
    }),
  );
  return (posed, gains) => {
    const rotationOf: (name: string, hintIndex: number) => IAutoMovieQuaternion = prepareBoneRotation(posed);
    let active: number = 0;
    for (const [k, { from, to }] of folds.entries()) {
      let most: number = -Infinity;
      for (const { swing, boneIndex, parentIndex, restDirection } of swingsOf[k]!) {
        const now: IAutoMovieVector3 = rotateVector(
          multiply(
            inverse(rotationOf(swing.parent, parentIndex)),
            rotationOf(swing.bone, boneIndex),
          ),
          swing.axis,
        );
        const bend: number = bendOf(now, restDirection, swing.toward);
        if (bend > most) most = bend;
      }
      const gain: number = smoothstep(Math.min(1, Math.max(0, (most - from) / (to - from))));
      gains[k] = gain;
      if (gain !== 0) ++active;
    }
    return active;
  };

  function indexOf(name: string): number {
    const index: number | undefined = restIndexByName.get(name);
    if (index === undefined) throw new Error(`A skin's folds read "${name}", which the pose lacks.`);
    return index;
  }
}

interface IIndexedSwing {
  readonly swing: IAutoMovieMeshSkinCorrectives.ISwing;
  readonly boneIndex: number;
  readonly parentIndex: number;
  readonly restDirection: IAutoMovieVector3;
}

/** How far a direction has bent from its rest towards one side, radians. */
function bendOf(
  now: IAutoMovieVector3,
  rest: IAutoMovieVector3,
  toward: IAutoMovieVector3,
): number {
  const angle: number =
    2 *
    atan2Binary64(
      hypotBinary64(now.x - rest.x, now.y - rest.y, now.z - rest.z),
      hypotBinary64(now.x + rest.x, now.y + rest.y, now.z + rest.z),
    );
  const along: number = now.x * rest.x + now.y * rest.y + now.z * rest.z;
  const x: number = now.x - along * rest.x;
  const y: number = now.y - along * rest.y;
  const z: number = now.z - along * rest.z;
  const across: number = hypotBinary64(x, y, z);
  return across === 0
    ? 0
    : (angle * Math.max(0, x * toward.x + y * toward.y + z * toward.z)) /
      across;
}
