import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import { finiteBinary64Grid } from "../../binary64/finiteBinary64Grid";
import type { ISeparationGap } from "../../shape-separation/ISeparationGap";
import { compareSeparationGaps } from "../../shape-separation/compareSeparationGaps";
import { upperSum } from "../../shape-separation/upperSum";
import * as zero from "../../vectors/vector3/ZERO";
import type { IPhysicalShapeRaySpan } from "./IPhysicalShapeRaySpan";
import type { IRayLine } from "./IRayLine";
import { missesBall } from "./missesBall";
import { rayEntryError } from "./rayEntryError";
import { spanSphere } from "./spanSphere";

/**
 * Intersect a line with a capsule about the Y axis of its own frame.
 *
 * The capsule is the union of two balls and the cylinder between them. It is
 * convex, so its span runs from the first entry to the last exit of the three.
 */
export function spanCapsule(
  from: IAutoMovieVector3,
  along: IAutoMovieVector3,
  radius: number,
  halfLength: number,
  reach: number = Infinity,
  refine: boolean = false,
  line?: IRayLine,
): IPhysicalShapeRaySpan | undefined {
  if (line) refine = true;
  if (halfLength === 0) return spanSphere(from, along, zero.ZERO, radius, reach, refine, line);
  if (line?.near && missesBall(line.near, zero.ZERO, upperSum(halfLength, radius))) return undefined;
  const grid: readonly bigint[] | undefined = line?.grid();
  let span: IPhysicalShapeRaySpan | undefined;
  let uncertain: boolean = false;
  const top = spanSphere(from, along, { x: 0, y: halfLength, z: 0 }, radius, Infinity, refine, line);
  const bottom = spanSphere(from, along, { x: 0, y: -halfLength, z: 0 }, radius, Infinity, refine, line);
  const barrel = side();
  if (uncertain) return spanCapsule(from, along, radius, halfLength, reach, true);
  for (const piece of [top, bottom, barrel]) {
    if (!piece) continue;
    if (!span) {
      span = piece;
      continue;
    }
    let earlier: boolean = piece.enter < span.enter;
    if (piece.entry && span.entry)
      earlier = compareSeparationGaps(piece.entry, span.entry) < 0;
    else if (Math.abs(piece.enter - span.enter) <= rayEntryError(piece) + rayEntryError(span))
      return spanCapsule(from, along, radius, halfLength, reach, true);
    const behind: boolean = (piece.behind === true || piece.leave < 0) &&
      (span.behind === true || span.leave < 0);
    // Copying a piece would work out its normal, so the one entered first takes the ends.
    const leave: number = Math.max(piece.leave, span.leave);
    if (earlier) span = piece;
    span.leave = leave;
    span.behind = behind;
  }
  if (span && reach !== Infinity && Math.abs(span.enter - reach) <= rayEntryError(span)) {
    if (!span.entry) return spanCapsule(from, along, radius, halfLength, reach, true);
    const [limit, unit] = finiteBinary64Grid([reach, 1]);
    if (compareSeparationGaps(span.entry, {
      squared: 0n, radius: -limit!, denominator: unit!, scale: 0,
    }) > 0) return undefined;
  }
  return span && span.enter <= reach ? span : undefined;

  /** Intersect the transverse disk and keep only crossings between the ends. */
  function side(): IPhysicalShapeRaySpan | undefined {
    if (grid ? grid[3] === 0n && grid[5] === 0n : along.x === 0 && along.z === 0) return undefined;
    // The exact disk calculation accepts a nonunit direction. Using it
    // directly keeps the same travel parameter as both cap spheres.
    const share: number = refine ? 1 : hypotBinary64(along.x, along.z);
    const disk = spanSphere(
      { x: from.x, y: 0, z: from.z },
      { x: along.x / share, y: 0, z: along.z / share },
      zero.ZERO,
      radius, Infinity, refine,
      line && grid && {
        near: line.near && {
          ...line.near,
          from: { ...line.near.from, y: 0 },
          along: { ...line.near.along, y: 0 },
        },
        grid: () => [grid[0]!, 0n, grid[2]!, grid[3]!, 0n, grid[5]!, grid[6]!],
      },
    );
    if (!disk) return undefined;
    const enter: number = disk.enter / share;
    const leave: number = disk.leave / share;
    if (refine) {
      const entry: ISeparationGap = disk.entry!;
      const exit: ISeparationGap = { ...entry, interior: false };
      const first: boolean = within(entry);
      const last: boolean = within(exit);
      if (!first && !last) return undefined;
      return {
        enter: first ? enter : leave,
        entry: first ? entry : exit,
        leave: last ? leave : enter,
        get normal(): IAutoMovieVector3 {
          return disk.normal;
        },
        behind: compareSeparationGaps(last ? exit : entry, ZERO) < 0,
      };
    }
    const first: number = from.y + along.y * enter;
    const last: number = from.y + along.y * leave;
    const error: number = rayEntryError(disk) / share +
      8 * Number.EPSILON * Math.max(Math.abs(enter), Math.abs(leave)) + Number.MIN_VALUE;
    const slack: number = Math.abs(along.y) * error +
      8 * Number.EPSILON * Math.max(halfLength, Math.abs(from.y), Math.abs(first), Math.abs(last)) +
      8 * Number.MIN_VALUE;
    if (disk.entry || error === Infinity ||
        Math.min(Math.abs(Math.abs(first) - halfLength), Math.abs(Math.abs(last) - halfLength)) <= slack) {
      uncertain = true;
      return undefined;
    }
    if (Math.abs(first) <= halfLength)
      return { enter, leave: Math.abs(last) <= halfLength ? leave : enter, normal: disk.normal, error };
    return Math.abs(last) <= halfLength ? { enter: leave, leave, normal: disk.normal, error } : undefined;
  }

  function within(time: ISeparationGap): boolean {
    const g = finiteBinary64Grid([from.y, along.y, halfLength, 1]);
    const y: bigint = grid ? grid[1]! * g[3]! : g[0]!;
    const rate: bigint = grid ? grid[4]! * g[3]! : g[1]!;
    const half: bigint = grid ? grid[6]! * g[2]! : g[2]!;
    if (rate === 0n) return -half <= y && y <= half;
    const denominator: bigint = rate! < 0n ? -rate! : rate!;
    const origin: bigint = rate! < 0n ? -y! : y!;
    return compareSeparationGaps(time, { squared: 0n, radius: origin + half!, denominator, scale: 0 }) >= 0 &&
      compareSeparationGaps(time, { squared: 0n, radius: origin - half!, denominator, scale: 0 }) <= 0;
  }
}

const ZERO: ISeparationGap = { squared: 0n, radius: 0n, denominator: 1n, scale: 0 };
