import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import type { IPreparedPhysicalGeometryShape } from "./IPreparedPhysicalGeometryShape";
import { NativePhysicalGeometryQueries } from "./NativePhysicalGeometryQueries";
import { readPhysicalGeometryContactReceipt } from "./readPhysicalGeometryContactReceipt";

type Queries = IAutoMoviePreparePhysicalGeometry.IQueries;
type Pose = IAutoMovieRigidTransform;
type Bounds = IAutoMoviePhysicalShapeBounds.IResult;

/** Cross-owner contact of fixed shapes, read through a sweep of their boxes. */
export interface IPhysicalGeometryPairSweep {
  /**
   * Bound every shape at its pose and list the cross-owner pairs that contact
   * may report.
   *
   * @param poses Pose of each shape, by shape index, kept until the last
   *   contact read of this sweep.
   * @returns Keys `first * shapes + second` with `first < second`, ascending,
   *   valid until the next sweep.
   */
  sweep(poses: readonly Pose[]): readonly number[];

  /**
   * Contact of a listed pair at zero prediction, equal to
   * `preparePhysicalGeometryContact` at the poses of the last sweep.
   */
  contact(first: number, second: number, t: number): IAutoMovieContactReceipt | null;
}

/**
 * Prepare a sweep-and-prune over fixed shapes for zero-prediction contact.
 *
 * Native contact returns null for a pair whose boxes are apart on any axis.
 * Each sweep bounds every native shape once, keeps them sorted by `min.x` by
 * insertion from the previous order, and lists only pairs whose boxes meet
 * on all three axes by that same comparison, so the receipts of the listed
 * pairs are exactly the non-null receipts of all pairs. A shape without
 * native geometry, or a provider whose contact method is replaced, pairs
 * with every shape of another owner.
 *
 * Per frame: one bounds read per shape, the insertion pass, the sweep and
 * the sort of listed keys. Preparation: the order and per-shape buffers.
 *
 * @param geometry Provider the shapes were prepared against.
 * @param shapes Fixed shapes, indexed like the poses of each sweep.
 * @param owners Owner of each shape; same-owner pairs are never listed.
 */
export function preparePhysicalGeometryPairSweep(
  geometry: Queries,
  shapes: readonly IPreparedPhysicalGeometryShape[],
  owners: readonly number[],
): IPhysicalGeometryPairSweep {
  const count: number = shapes.length;
  const order: number[] = [];
  const loose: number[] = [];
  for (let index: number = 0; index < count; ++index)
    (shapes[index]!.native === undefined ? loose : order).push(index);
  const bounds: Bounds[] = new Array<Bounds>(count);
  const keys: number[] = [];
  let poses: readonly Pose[] = [];

  /** Every cross-owner pair, for a provider whose contact cannot be culled. */
  const listAll = (): void => {
    for (let first: number = 0; first < count; ++first)
      for (let second: number = first + 1; second < count; ++second)
        if (owners[first] !== owners[second]) keys.push(first * count + second);
  };

  return {
    sweep: (current: readonly Pose[]): readonly number[] => {
      poses = current;
      keys.length = 0;
      if (geometry.contact !== NativePhysicalGeometryQueries.contactMethod) {
        listAll();
        return keys;
      }
      for (const index of order) bounds[index] = shapes[index]!.native!.bounds(current[index]!);
      for (let k: number = 1; k < order.length; ++k) {
        const index: number = order[k]!;
        const min: number = bounds[index]!.min.x;
        let m: number = k - 1;
        for (; m >= 0 && bounds[order[m]!]!.min.x > min; --m) order[m + 1] = order[m]!;
        order[m + 1] = index;
      }
      for (let k: number = 0; k < order.length; ++k) {
        const a: number = order[k]!;
        const boxA: Bounds = bounds[a]!;
        for (let m: number = k + 1; m < order.length; ++m) {
          const b: number = order[m]!;
          const boxB: Bounds = bounds[b]!;
          // Every later box starts at least this far along x.
          if (boxB.min.x - boxA.max.x > 0) break;
          if (
            owners[a] === owners[b] ||
            Math.max(boxA.min.y - boxB.max.y, boxB.min.y - boxA.max.y) > 0 ||
            Math.max(boxA.min.z - boxB.max.z, boxB.min.z - boxA.max.z) > 0
          )
            continue;
          keys.push(a < b ? a * count + b : b * count + a);
        }
      }
      for (const a of loose)
        for (let b: number = 0; b < count; ++b)
          if (owners[a] !== owners[b] && (shapes[b]!.native !== undefined || a < b))
            keys.push(a < b ? a * count + b : b * count + a);
      keys.sort((x: number, y: number): number => x - y);
      return keys;
    },
    contact: (first: number, second: number, t: number): IAutoMovieContactReceipt | null => {
      const a: IPreparedPhysicalGeometryShape = shapes[first]!;
      const b: IPreparedPhysicalGeometryShape = shapes[second]!;
      const poseA: Pose = poses[first]!;
      const poseB: Pose = poses[second]!;
      const requested: Queries["contact"] = geometry.contact;
      if (a.native === undefined || b.native === undefined || requested !== NativePhysicalGeometryQueries.contactMethod)
        return Reflect.apply(requested, geometry, [{ ...a.collider, pose: poseA }, { ...b.collider, pose: poseB }, t]);
      const boundsA: Bounds = bounds[first]!;
      const boundsB: Bounds = bounds[second]!;
      return readPhysicalGeometryContactReceipt(a.collider, b.collider, t, 0, boundsA, boundsB, () =>
        AutoMovieEnginePhysics.readShapePairContact(a.native!, b.native!, poseA, poseB, [boundsA, boundsB]),
      );
    },
  };
}
