import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieCorePhysics } from "../../physics/dynamics/AutoMovieCorePhysics";
import { prepareSweepAndPrune } from "../spatial-search/prepareSweepAndPrune";
import type { IPhysicalGeometryPairSweep } from "./IPhysicalGeometryPairSweep";
import type { IPreparedPhysicalGeometryShape } from "./IPreparedPhysicalGeometryShape";
import { NativePhysicalGeometryQueries } from "./NativePhysicalGeometryQueries";
import { readPhysicalGeometryContactReceipt } from "./readPhysicalGeometryContactReceipt";

/**
 * Prepare a sweep-and-prune over fixed shapes for zero-prediction contact.
 *
 * Native contact returns null for a pair whose boxes are apart on any axis.
 * Each sweep bounds every native shape once and lists only the pairs whose
 * boxes overlap on all three axes, bounds included, by the broad phase
 * `prepareSweepAndPrune`, so the receipts of the listed pairs are exactly
 * the non-null receipts of all pairs. A shape without native geometry, or a
 * provider whose contact method is replaced, pairs with every shape of
 * another owner.
 *
 * Per frame: one bounds read per native shape, one broad-phase sweep and
 * the sort of listed keys. Preparation: the broad phase and per-shape
 * buffers.
 *
 * @param geometry Provider the shapes were prepared against.
 * @param shapes Fixed shapes, indexed like the poses of each sweep.
 * @param owners Owner of each shape; same-owner pairs are never listed.
 */
export function preparePhysicalGeometryPairSweep(
  geometry: IAutoMoviePreparePhysicalGeometry.IQueries,
  shapes: readonly IPreparedPhysicalGeometryShape[],
  owners: readonly number[],
): IPhysicalGeometryPairSweep {
  const count: number = shapes.length;
  const native: number[] = [];
  const loose: number[] = [];
  for (let index: number = 0; index < count; ++index)
    (shapes[index]!.native === undefined ? loose : native).push(index);
  const sweepBoxes: (
    bounds: Float64Array,
    meet: (one: number, other: number) => void,
  ) => void = prepareSweepAndPrune(native.length);
  const boxes: Float64Array = new Float64Array(native.length * 6);
  const bounds: IAutoMoviePhysicalShapeBounds.IResult[] =
    new Array<IAutoMoviePhysicalShapeBounds.IResult>(count);
  const keys: number[] = [];
  let poses: readonly IAutoMovieRigidTransform[] = [];

  /** List a native pair the broad phase found by its shape indices. */
  const meet = (one: number, other: number): void => {
    const a: number = native[one]!;
    const b: number = native[other]!;
    if (owners[a] !== owners[b])
      keys.push(a < b ? a * count + b : b * count + a);
  };

  return {
    sweep: (
      current: readonly IAutoMovieRigidTransform[],
    ): readonly number[] => {
      poses = current;
      keys.length = 0;
      if (geometry.contact !== NativePhysicalGeometryQueries.contactMethod) {
        for (let first: number = 0; first < count; ++first)
          for (let second: number = first + 1; second < count; ++second)
            if (owners[first] !== owners[second])
              keys.push(first * count + second);
        return keys;
      }
      for (let k: number = 0; k < native.length; ++k) {
        const index: number = native[k]!;
        const box: IAutoMoviePhysicalShapeBounds.IResult =
          shapes[index]!.native!.bounds(current[index]!);
        bounds[index] = box;
        boxes[k * 6] = box.min.x;
        boxes[k * 6 + 1] = box.min.y;
        boxes[k * 6 + 2] = box.min.z;
        boxes[k * 6 + 3] = box.max.x;
        boxes[k * 6 + 4] = box.max.y;
        boxes[k * 6 + 5] = box.max.z;
      }
      sweepBoxes(boxes, meet);
      for (const a of loose)
        for (let b: number = 0; b < count; ++b)
          if (
            owners[a] !== owners[b] &&
            (shapes[b]!.native !== undefined || a < b)
          )
            keys.push(a < b ? a * count + b : b * count + a);
      keys.sort((x: number, y: number): number => x - y);
      return keys;
    },
    contact: (
      first: number,
      second: number,
      t: number,
    ): IAutoMovieContactReceipt | null => {
      const a: IPreparedPhysicalGeometryShape = shapes[first]!;
      const b: IPreparedPhysicalGeometryShape = shapes[second]!;
      const poseA: IAutoMovieRigidTransform = poses[first]!;
      const poseB: IAutoMovieRigidTransform = poses[second]!;
      const requested: IAutoMoviePreparePhysicalGeometry.IQueries["contact"] =
        geometry.contact;
      if (
        a.native === undefined ||
        b.native === undefined ||
        requested !== NativePhysicalGeometryQueries.contactMethod
      )
        return Reflect.apply(requested, geometry, [
          { ...a.collider, pose: poseA },
          { ...b.collider, pose: poseB },
          t,
        ]);
      const boundsA: IAutoMoviePhysicalShapeBounds.IResult = bounds[first]!;
      const boundsB: IAutoMoviePhysicalShapeBounds.IResult = bounds[second]!;
      return readPhysicalGeometryContactReceipt(
        a.collider,
        b.collider,
        t,
        0,
        boundsA,
        boundsB,
        () =>
          AutoMovieCorePhysics.readShapePairContact(
            a.native!,
            b.native!,
            poseA,
            poseB,
            [boundsA, boundsB],
          ),
      );
    },
  };
}
