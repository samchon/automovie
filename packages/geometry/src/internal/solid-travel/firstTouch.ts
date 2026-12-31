import type { IAutoMovieCompilerEnvironment } from "@automovie/interface";

import { adjacentFloat64 } from "../binary64/binary64Operations";
import { EnvironmentFault } from "../environment-runtime/EnvironmentFault";
import type { ISurfaceGap } from "../surface-gap/ISurfaceGap";
import type { ISurfaceGapWorkspace } from "../surface-gap/ISurfaceGapWorkspace";
import { createSurfaceGap } from "../surface-gap/createSurfaceGap";
import { createSurfaceGapWorkspace } from "../surface-gap/createSurfaceGapWorkspace";
import type { ITravelEntry } from "./ITravelEntry";
import type { ITraveller } from "./ITraveller";
import { compareEntries } from "./compareEntries";
import { linearSphereEntry } from "./linearSphereEntry";
import { missesPace } from "./missesPace";
import { prepareTraveller } from "./prepareTraveller";
import { readTravelWitness } from "./readTravelWitness";
import { sameSweep } from "./sameSweep";
import { surfaceEntry } from "./surfaceEntry";

/**
 * Find the first entry below the margin, with the earliest readable
 * witness. Report any pair that could have entered earlier beside it.
 */
export function firstTouch(
  { body, others, margin }: IAutoMovieCompilerEnvironment.ITravel,
  tell: (fault: EnvironmentFault) => void,
): IAutoMovieCompilerEnvironment.ITouch | null {
  if (margin !== undefined && margin <= 0)
    tell(new EnvironmentFault(["margin"], `Two solids cannot be told to touch at no distance, so ${MARGIN} m is taken.`,
      undefined, undefined, margin));
  const near: number = margin !== undefined && margin > 0 ? margin : MARGIN;
  const mover: ITraveller | null = prepareTraveller(body, ["body"], tell);
  const met: readonly ITraveller[] = others.flatMap((other, i) =>
    prepareTraveller(other, ["others", i], tell) ?? [],
  );
  if (!mover || met.length === 0) return null;
  let work: ISurfaceGapWorkspace | undefined;
  const workspace = (): ISurfaceGapWorkspace => {
    work ??= createSurfaceGapWorkspace(
      [mover, ...met].flatMap(({ solids }) => solids.map((solid) => solid.body)),
    );
    return work;
  };
  const gap: ISurfaceGap = createSurfaceGap();
  let best: ITravelEntry | null = null;
  let winner: readonly [ITraveller.ISolid, ITraveller, ITraveller.ISolid] | undefined;
  let value: IAutoMovieCompilerEnvironment.ITouch | null = null;
  let end: number = mover.end;
  for (const other of met) end = Math.max(end, other.end);
  const moverEnvelope: ITrackEnvelope = trackEnvelope(mover.stops);
  const open: Array<readonly [ITravelEntry, EnvironmentFault]> = [];
  for (const other of met) {
    const otherEnvelope: ITrackEnvelope = trackEnvelope(other.stops);
    for (const own of mover.solids)
      for (const solid of other.solids) {
        if (missesTrack(moverEnvelope, own, otherEnvelope, solid, near)) continue;
        let start: number = mover.start;
        while (start <= end && (best === null || start <= (best.unresolved ? best.time! : best.high))) {
          const a: number = mover.passed(start);
          const b: number = other.passed(start);
          const until: number = Math.min(end, mover.stops[a + 1]?.time ?? end,
            other.stops[b + 1]?.time ?? end);
          if (missesPace(mover.stops, a, own, other.stops, b, solid, near)) {
            if (until === end) break;
            start = until;
            continue;
          }
          const exact: ITravelEntry | null | undefined =
            linearSphereEntry(mover, own, other, solid, start, until, near);
          const entry: ITravelEntry | null = exact === undefined
            ? surfaceEntry(mover, own, other, solid, start, until, near, workspace(), gap)
            : exact;
          if (entry !== null) {
            const order: number | null = best === null ? -1 : best.unresolved ? null : compareEntries(entry, best);
            if (order !== null && order >= 0) break;
            if (order === null && winner && !entry.unresolved && !best?.unresolved &&
                sameSweep(mover, own.source, mover, winner[0].source) &&
                sameSweep(other, solid.source, winner[1], winner[2].source)) break;
            const { time, low, high } = entry;
            const readable: boolean = time !== null && entry.gap !== undefined && entry.gap < near &&
              readTravelWitness(mover, own, other, solid, time, workspace, gap);
            if (!readable || entry.unresolved || (order === null && !best?.unresolved)) {
              open.push([entry, new EnvironmentFault(solid.path,
                `First contact of ${mover.id}/${own.id} and ${other.id}/${solid.id} is unresolved over [${low}, ${high}] s.`,
                undefined, "Supply closer stops or a time origin with finer resolution.")]);
            }
            if (readable && time !== null) {
              if (value === null || (order !== null && !entry.unresolved) || time < value.time) {
                best = entry;
                winner = [own, other, solid];
                value = {
                  id: other.id, own: own.id, solid: solid.id, time,
                  gap: entry.gap!, at: { ...gap.pointB }, normal: { ...gap.normal },
                };
                // Never clip another pair at this witness. It could enter
                // earlier but need a later time to report a strict gap.
              }
              break;
            }
          }
          if (until === end) break;
          start = until;
        }
      }
  }
  for (const [entry, fault] of open)
    if (best === null || best.unresolved || (compareEntries(entry, best) ?? 0) <= 0) tell(fault);
  return value;
}

/** Default planned contact distance in metres, as for a body at rest. */
const MARGIN: number = 0.001;

const TRACK_AXES = ["x", "y", "z"] as const;

interface ITrackEnvelope {
  readonly min: readonly [number, number, number];
  readonly max: readonly [number, number, number];
  readonly fixed: readonly [boolean, boolean, boolean];
}

function trackEnvelope(stops: readonly ITraveller.IStop[]): ITrackEnvelope {
  let minX: number = Infinity, maxX: number = -Infinity;
  let minY: number = Infinity, maxY: number = -Infinity;
  let minZ: number = Infinity, maxZ: number = -Infinity;
  let fixedX: boolean = true, fixedY: boolean = true, fixedZ: boolean = true;
  for (let i: number = 0; i < stops.length; ++i) {
    const { position, rotation } = stops[i]!;
    if (position.x < minX) minX = position.x;
    if (position.x > maxX) maxX = position.x;
    if (position.y < minY) minY = position.y;
    if (position.y > maxY) maxY = position.y;
    if (position.z < minZ) minZ = position.z;
    if (position.z > maxZ) maxZ = position.z;
    if (rotation.y !== 0 || rotation.z !== 0) fixedX = false;
    if (rotation.z !== 0 || rotation.x !== 0) fixedY = false;
    if (rotation.x !== 0 || rotation.y !== 0) fixedZ = false;
  }
  return {
    min: [minX, minY, minZ],
    max: [maxX, maxY, maxZ],
    fixed: [fixedX, fixedY, fixedZ],
  };
}

function solidHalfOnAxis(
  solid: ITraveller.ISolid,
  fixedAxis: boolean,
  axis: number,
): number {
  if (solid.source.kind === "sphere") {
    const { x, y, z } = solid.source.transform.position;
    if (x === 0 && y === 0 && z === 0) return solid.source.radius;
  }
  return fixedAxis ? solid.widths[axis]! : solid.reach;
}

/** Reject a solid pair before walking stops when their whole-track envelopes stay beyond margin. */
function missesTrack(
  first: ITrackEnvelope,
  own: ITraveller.ISolid,
  second: ITrackEnvelope,
  other: ITraveller.ISolid,
  margin: number,
): boolean {
  for (let axis: number = 0; axis < TRACK_AXES.length; ++axis) {
    const apart: number = Math.max(
      first.min[axis]! - second.max[axis]!,
      second.min[axis]! - first.max[axis]!,
    );
    if (apart <= margin || apart > Number.MAX_VALUE) continue;
    const left: number = solidHalfOnAxis(own, first.fixed[axis]!, axis);
    if (left >= apart) continue;
    const width: number = left + solidHalfOnAxis(other, second.fixed[axis]!, axis);
    if (width >= apart) continue;
    const limit: number = adjacentFloat64(width, true) + margin;
    if (
      limit < Number.MAX_VALUE &&
      adjacentFloat64(apart, false) > adjacentFloat64(limit, true)
    )
      return true;
  }
  return false;
}
