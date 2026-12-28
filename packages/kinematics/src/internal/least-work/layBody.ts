import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieRigFreedom,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IBaseUse } from "./IBaseUse";
import type { IBodyBases } from "./IBodyBases";
import type { IKeyedCurves } from "./IKeyedCurves";
import type { IRootAxes } from "./IRootAxes";
import { coordinateFreedom } from "./coordinateFreedom";
import { coordinateTolerance } from "./coordinateTolerance";
import { couplingCoordinates } from "./couplingCoordinates";
import { followCouplings } from "./followCouplings";
import { layRoot } from "./layRoot";
import { layTrack } from "./layTrack";
import { readBases } from "./readBases";
import { readKnot } from "./readKnot";
import { rootAxes } from "./rootAxes";
import { statedStart } from "./statedStart";

/**
 * Lay the bases of one body, and tell what they miss.
 *
 * @param ground What was laid before, with every body that its root follows, and the frames of
 *   the movements without some statements.
 * @param stated Numbers of the statements that give the body a base, rising.
 * @param way What a path or its mass gives its root, or `null`.
 * @param findings What is told is added here.
 */
export function layBody(
  ground: {
    readonly staging: IAutoMovieResolvedStaging;
    readonly schedule: IAutoMovieResolvedSchedule;
    readonly pieces: readonly IAutoMovieResolvedPieces[];
    readonly tracks: readonly AutoMovieKinematicsFrameReading.ITrack[];
  },
  body: number,
  stated: readonly number[],
  way: IAutoMovieResolvedPieces | null,
  findings: StagedFinding[],
  curves?: IKeyedCurves,
  only?: { readonly root: boolean; readonly coordinates: ReadonlySet<number> | null },
): IAutoMovieResolvedPieces {
  const { staging, schedule } = ground;
  const { id, rig, start, from, to } = staging.bodies[body]!;
  const second = (moment: number): number => (schedule.seconds[moment]! < Infinity
    ? schedule.seconds[moment]!
    : schedule.seconds[1]!);
  const life: IAutoMovieMotionInterval = {
    start: second(from),
    end: second(to),
  };
  const wantRoot: boolean = only?.root ?? true;
  let wantCoords: ReadonlySet<number> | null = only?.coordinates ?? null;
  if (wantCoords !== null && wantCoords.size > 0 && rig.couplings.length > 0) {
    // Expand demanded coordinates to their coupling connected component so coupled followers stay exact.
    const expanded = new Set<number>(wantCoords);
    let grew = true;
    while (grew) {
      grew = false;
      for (const coupling of rig.couplings) {
        const members = couplingCoordinates(rig, coupling);
        if (!members.some((c) => expanded.has(c))) continue;
        for (const c of members) {
          if (!expanded.has(c)) {
            expanded.add(c);
            grew = true;
          }
        }
      }
    }
    wantCoords = expanded;
  }
  const axes: IRootAxes | null = wantRoot ? rootAxes(ground, body, way, life.start) : null;
  const bases: IBodyBases = readBases(
    staging,
    schedule,
    body,
    stated,
    axes,
    findings,
    wantCoords,
  );

  const still: Float64Array = Float64Array.from(
    rig.coordinates,
    (one, index: number): number => start?.values[index] ?? one.rest,
  );
  const coordinates: (IAutoMovieStagedCurve | null)[] = rig.coordinates.map(
    (one, index: number): IAutoMovieStagedCurve | null => {
      if (wantCoords !== null && !wantCoords.has(index)) return null;
      const begins = statedStart(staging, body, index);
      const freedom: IAutoMovieRigFreedom | null = coordinateFreedom(rig, index);
      const laid = layTrack(
        {
          name: `${id} ${one.of}${one.axis === null ? "" : ` ${one.axis}`}`,
          kind: "scalar",
          life,
          value: begins.value ? [start!.values[index]!] : null,
          rate: begins.rate ? [start!.rates[index]!] : null,
          open: !begins.rate,
          limits: {
            speed: freedom?.speed ?? null,
            acceleration: freedom?.acceleration ?? null,
          },
          tolerance: coordinateTolerance(rig, index, staging.staging.tolerance),
          time: staging.staging.tolerance.time,
          uses: bases.coordinates[index]!,
        },
        findings,
        curves,
      );
      if (laid === null) return null;
      if (laid instanceof Float64Array) {
        still[index] = laid[0]!;
        return null;
      }
      still[index] = readKnot(laid, life.start, "right").value[0]!;
      return laid;
    },
  );
  const root = wantRoot
    ? layRoot(staging, body, life, bases, axes!, way, findings, curves)
    : { holder: way?.holder ?? -1, place: way?.place ?? null, attitude: way?.attitude ?? null };

  if (rig.couplings.length === 0 || (wantCoords !== null && wantCoords.size === 0)) {
    return {
      body,
      interval: life,
      ...root,
      coordinates,
      still,
    };
  }
  const named: ReadonlySet<number> = new Set(
    bases.coordinates.flatMap(
      (uses: readonly IBaseUse[], index: number): number[] => (uses.length > 0
        ? [index]
        : []),
    ),
  );
  return {
    body,
    interval: life,
    ...root,
    ...followCouplings(staging, body, life, named, { coordinates, still }),
  };
}
