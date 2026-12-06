import type {
  IAutoMovieProjectSoftCordSelfContact,
} from "@automovie/interface";

import { appendCordCandidates } from "./appendCordCandidates";
import { cordCellNeighbours } from "./cordCellNeighbours";
import { cordGridOrigin } from "./cordGridOrigin";
import type { ISoftCordBuffers } from "./ISoftCordBuffers";
import {
  prepareSeparateSoftCordSegments,
} from "./prepareSeparateSoftCordSegments";
import { reuseCordGridBucket } from "./reuseCordGridBucket";
import { reuseCordGridMap } from "./reuseCordGridMap";
import { softCordCellIndex } from "./softCordCellIndex";
import { softCordParticleDistance } from "./softCordParticleDistance";

/**
 * Prepare the projection of detected nonadjacent cord-segment penetrations
 * along the line between their closest points, with Coulomb friction, in place
 * on predicted positions. One ordered pass does not certify separation of
 * every pair.
 *
 * A cord is a one-wide lattice, its particles in index order along it and
 * segment s joining particles s and s + 1. Each segment is a capsule of the
 * domain's `thickness` (its radius). For two segments, the closest points p =
 * a0 + s (a1 - a0) and q = b0 + t (b1 - b0) come from the clamped
 * segment-segment solution of Ericson ("Real-Time Collision Detection", 2005,
 * section 5.1.9). The non-penetration constraint C = |p - q| - 2r (r the
 * radius) has gradients (1 - s) n and s n on a0 and a1 and -(1 - t) n and -t
 * n on b0 and b1, n the unit direction from q to p; an active one (C < 0) is
 * projected as a position-based constraint with those gradients and the
 * particles' inverse masses (Müller, Heidelberger, Hennix and Ratcliff 2007,
 * "Position based dynamics", section 3.3).
 *
 * Friction is the position-based Coulomb model of Macklin, Müller, Chentanez
 * and Kim 2014 ("Unified particle physics for real-time applications", ACM
 * TOG 33(4):153, section 6.1), with one coefficient for sticking and sliding:
 * the relative tangential displacement of the two closest points over the
 * step is removed entirely while it is under mu times the penetration depth,
 * and shortened by mu times the depth above it, distributed over the four
 * particles as the normal correction is.
 *
 * Candidate pairs come from a uniform grid whose cell is the longest segment
 * plus two radii, so two segments within two radii of each other have
 * midpoints in neighbouring cells. The 27-cell query follows
 * PositionBasedDynamics `aa62c44f`, `Simulation/NeighborhoodSearchSpatialHashing.cpp`
 * (Teschner et al. 2003). The grid snapshots candidate positions at the
 * start of the pass. A distant axis uses a local origin fixed for that
 * pass so translation does not erase midpoint precision. Read each source
 * segment's current cell before its query, then project the candidates in
 * ascending segment order.
 * Closest-point coincidence has no separating direction and is skipped.
 * The declared `dt * referenceSpeed <= thickness`
 * admission bound does not clamp actual particle speed; this discrete
 * projection is not continuous collision detection and cannot rule out
 * tunnelling.
 */
export function prepareProjectSoftCordSelfContact(
  props: Pick<
    IAutoMovieProjectSoftCordSelfContact.IProps,
    "count" | "radius" | "friction"
  >,
): (
  moment: Pick<
    IAutoMovieProjectSoftCordSelfContact.IProps,
    "position" | "predicted" | "inverseMass"
  >,
) => number {
  const segments: number = props.count - 1;
  const reach: number = 2 * props.radius;
  const separate: (moment: ISoftCordBuffers, a: number, b: number) => boolean =
    prepareSeparateSoftCordSegments(reach, props.friction);
  // The projector owns its grid and scratch; each pass refills them before
  // any read, so interleaved runs of one projector cannot see stale cells.
  const grid: Map<number, Map<number, Map<number, number[]>>> = new Map();
  const rowPool: Map<number, Map<number, number[]>>[] = [];
  const slicePool: Map<number, number[]>[] = [];
  const bucketPool: number[][] = [];
  const xs: number[] = [];
  const ys: number[] = [];
  const zs: number[] = [];
  const candidates: number[] = [];
  return (
    moment: Pick<
      IAutoMovieProjectSoftCordSelfContact.IProps,
      "position" | "predicted" | "inverseMass"
    >,
  ): number => {
    // The pair projection reads the positions and the inverse masses from
    // `moment`; the grid needs only the predicted positions.
    const { predicted }: typeof moment = moment;
    if (segments < 3) return 0;

    // The grid: a cell the longest segment plus two radii wide.
    let longest: number = 0;
    for (let s: number = 0; s < segments; ++s)
      longest = Math.max(longest, softCordParticleDistance(predicted, s, s + 1));
    const cell: number = longest + reach;
    const originX: number = cordGridOrigin(predicted[0]!, cell, segments);
    const originY: number = cordGridOrigin(predicted[1]!, cell, segments);
    const originZ: number = cordGridOrigin(predicted[2]!, cell, segments);
    // Every candidate's coordinates are read before any pair is separated.
    grid.clear();
    let rowsUsed: number = 0;
    let slicesUsed: number = 0;
    let bucketsUsed: number = 0;
    for (let b: number = 2; b < segments; ++b) {
      const x: number = softCordCellIndex(predicted, cell, b, 0, originX);
      const y: number = softCordCellIndex(predicted, cell, b, 1, originY);
      const z: number = softCordCellIndex(predicted, cell, b, 2, originZ);
      let rows: Map<number, Map<number, number[]>> | undefined = grid.get(x);
      if (rows === undefined) {
        rows = reuseCordGridMap(rowPool, rowsUsed++);
        grid.set(x, rows);
      }
      let slices: Map<number, number[]> | undefined = rows.get(y);
      if (slices === undefined) {
        slices = reuseCordGridMap(slicePool, slicesUsed++);
        rows.set(y, slices);
      }
      let bucket: number[] | undefined = slices.get(z);
      if (bucket === undefined) {
        bucket = reuseCordGridBucket(bucketPool, bucketsUsed++);
        slices.set(z, bucket);
      }
      bucket.push(b);
    }
    // Keep only as many pooled containers as this pass used.
    rowPool.length = rowsUsed;
    slicePool.length = slicesUsed;
    bucketPool.length = bucketsUsed;

    let contacts: number = 0;
    for (let a: number = 0; a + 2 < segments; ++a) {
      const minimum: number = a + 2;
      cordCellNeighbours(softCordCellIndex(predicted, cell, a, 0, originX), xs);
      cordCellNeighbours(softCordCellIndex(predicted, cell, a, 1, originY), ys);
      cordCellNeighbours(softCordCellIndex(predicted, cell, a, 2, originZ), zs);
      candidates.length = 0;
      let first: readonly number[] | undefined;
      for (const x of xs) {
        const rows: Map<number, Map<number, number[]>> | undefined =
          grid.get(x);
        if (rows === undefined) continue;
        for (const y of ys) {
          const slices: Map<number, number[]> | undefined = rows.get(y);
          if (slices === undefined) continue;
          for (const z of zs) {
            const bucket: number[] | undefined = slices.get(z);
            if (bucket === undefined || bucket[bucket.length - 1]! < minimum)
              continue;
            if (first === undefined) {
              first = bucket;
              continue;
            }
            if (candidates.length === 0)
              appendCordCandidates(first, minimum, candidates);
            appendCordCandidates(bucket, minimum, candidates);
          }
        }
      }
      if (first === undefined) continue;
      if (candidates.length === 0) {
        // The only contributing bucket already stores the eligible suffix
        // in the required segment order.
        let start: number = first.length - 1;
        while (start > 0 && first[start - 1]! >= minimum) --start;
        for (let i: number = start; i < first.length; ++i)
          if (separate(moment, a, first[i]!)) ++contacts;
        continue;
      }
      candidates.sort((a: number, b: number): number => a - b);
      for (const b of candidates) if (separate(moment, a, b)) ++contacts;
    }
    return contacts;
  };
}
