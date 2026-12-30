import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import type {
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

interface IIndexedFold {
  readonly from: number;
  readonly swings: readonly {
    readonly bone: string;
    readonly parent: string;
    readonly boneIndex: number;
    readonly parentIndex: number;
    readonly axis: IAutoMovieVector3;
    readonly toward: IAutoMovieVector3;
    readonly restDirection: IAutoMovieVector3;
  }[];
}

/**
 * Prepare a lightweight onset predicate for a skin's corrective folds.
 *
 * Returns a function that checks whether any fold bends past its `from` onset
 * in a given pose without building fold graphs or allocating offset buffers.
 * Callers can skip `prepareSkinOffsets` initialization and evaluation whenever
 * no fold is active.
 */
export function prepareHumanFoldActivity(
  correctives: IAutoMovieMeshSkinCorrectives | undefined,
  rest: readonly IAutoMovieResolvedBone[],
): (posed: readonly IAutoMovieResolvedBone[]) => boolean {
  if (!correctives || correctives.folds.length === 0 || correctives.moved.length === 0)
    return (): boolean => false;
  const byName: Map<string, number> = new Map(
    rest.map(({ bone }, index): [string, number] => [bone, index]),
  );
  const indexed: IIndexedFold[] = [];
  for (const fold of correctives.folds) {
    const swings: IIndexedFold["swings"][number][] = [];
    for (const swing of fold.swings) {
      const boneIndex: number | undefined = byName.get(swing.bone);
      const parentIndex: number | undefined = byName.get(swing.parent);
      // Missing rest bone: defer to prepareSkinOffsets so its exact error surfaces.
      if (boneIndex === undefined || parentIndex === undefined)
        return (): boolean => true;
      const restDirection: IAutoMovieVector3 = Q.rotateVector(
        Q.multiply(
          Q.inverse(rest[parentIndex]!.worldRotation),
          rest[boneIndex]!.worldRotation,
        ),
        swing.axis,
      );
      swings.push({
        bone: swing.bone,
        parent: swing.parent,
        boneIndex,
        parentIndex,
        axis: swing.axis,
        toward: swing.toward,
        restDirection,
      });
    }
    indexed.push({ from: fold.from, swings });
  }
  return (posed: readonly IAutoMovieResolvedBone[]): boolean => {
    const resolveRotation = AutoMovieGeometrySkinning.prepareBoneRotation(posed);
    for (let k: number = 0; k < indexed.length; ++k) {
      const fold: IIndexedFold = indexed[k]!;
      let maxBend: number = -Infinity;
      for (let s: number = 0; s < fold.swings.length; ++s) {
        const entry = fold.swings[s]!;
        const now: IAutoMovieVector3 = Q.rotateVector(
          Q.multiply(
            Q.inverse(resolveRotation(entry.parent, entry.parentIndex)),
            resolveRotation(entry.bone, entry.boneIndex),
          ),
          entry.axis,
        );
        const bend: number = foldBendOf(now, entry.restDirection, entry.toward);
        if (bend > maxBend) maxBend = bend;
      }
      if (maxBend > fold.from) return true;
    }
    return false;
  };
}

function foldBendOf(
  now: IAutoMovieVector3,
  restDir: IAutoMovieVector3,
  toward: IAutoMovieVector3,
): number {
  const angle: number =
    2 *
    AutoMovieGeometryMath.atan2(
      AutoMovieGeometryMath.hypot(
        now.x - restDir.x,
        now.y - restDir.y,
        now.z - restDir.z,
      ),
      AutoMovieGeometryMath.hypot(
        now.x + restDir.x,
        now.y + restDir.y,
        now.z + restDir.z,
      ),
    );
  const along: number =
    now.x * restDir.x + now.y * restDir.y + now.z * restDir.z;
  const x: number = now.x - along * restDir.x;
  const y: number = now.y - along * restDir.y;
  const z: number = now.z - along * restDir.z;
  const across: number = AutoMovieGeometryMath.hypot(x, y, z);
  return across === 0
    ? 0
    : (angle * Math.max(0, x * toward.x + y * toward.y + z * toward.z)) /
        across;
}
