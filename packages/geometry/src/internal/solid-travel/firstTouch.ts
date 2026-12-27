import type { IAutoMovieCompilerEnvironment } from "@automovie/interface";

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
  const open: Array<readonly [ITravelEntry, EnvironmentFault]> = [];
  for (const other of met)
    for (const own of mover.solids)
      for (const solid of other.solids) {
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
  for (const [entry, fault] of open)
    if (best === null || best.unresolved || (compareEntries(entry, best) ?? 0) <= 0) tell(fault);
  return value;
}

/** Default planned contact distance in metres, as for a body at rest. */
const MARGIN: number = 0.001;
