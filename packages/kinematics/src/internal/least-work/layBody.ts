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
import type { prepareWeights } from "../tree-sweep/prepareWeights";
import type { IBaseUse } from "./IBaseUse";
import type { IBodyBases } from "./IBodyBases";
import type { IKeyedCurves } from "./IKeyedCurves";
import type { IRootAxes } from "./IRootAxes";
import { connectedCoordinates } from "./connectedCoordinates";
import { coordinateFreedom } from "./coordinateFreedom";
import { coordinateTolerance } from "./coordinateTolerance";
import { followCouplings } from "./followCouplings";
import { layRoot } from "./layRoot";
import { layTrack } from "./layTrack";
import { openFit } from "./openFit";
import { readBases } from "./readBases";
import { readKnot } from "./readKnot";
import { rootAxes } from "./rootAxes";
import { statedStart } from "./statedStart";

/**
 * Lay the bases of one body, and tell what they miss.
 *
 * @param ground What was laid before, with every body that its root follows, the frames of the
 *   movements without some statements, and what weighs the rigs for all bodies of this pass.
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
    readonly weigh?: ReturnType<typeof prepareWeights>;
    /** Seconds at which every fit reads its law. */
    readonly instants?: readonly number[];
  },
  body: number,
  stated: readonly number[],
  way: IAutoMovieResolvedPieces | null,
  findings: StagedFinding[],
  curves?: IKeyedCurves,
  only?: { readonly root: boolean; readonly coordinates: ReadonlySet<number> | null },
): IAutoMovieResolvedPieces {
  const { staging, schedule, instants = [] } = ground;
  const { id, rig, start, from, to } = staging.bodies[body]!;
  const second = (moment: number): number => (schedule.seconds[moment]! < Infinity
    ? schedule.seconds[moment]!
    : schedule.seconds[1]!);
  const life: IAutoMovieMotionInterval = {
    start: second(from),
    end: second(to),
  };
  const wantRoot: boolean = only?.root ?? true;
  const wantCoords = only?.coordinates ? connectedCoordinates(rig, only.coordinates) : null;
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

  const nameOf = (index: number): string => {
    const { of, axis } = rig.coordinates[index]!;
    return `${id} ${of}${axis === null ? "" : ` ${axis}`}`;
  };
  const still: Float64Array = Float64Array.from(
    rig.coordinates,
    (one,index: number): number => start?.values[index] ?? one.rest,
  );
  const coordinates: (IAutoMovieStagedCurve | null)[] = rig.coordinates.map(
    (_, index: number): IAutoMovieStagedCurve | null => {
      if (wantCoords !== null && !wantCoords.has(index)) return null;
      const begins = statedStart(staging, body, index);
      const freedom: IAutoMovieRigFreedom | null = coordinateFreedom(rig, index);
      const laid = layTrack(
        {
          name: nameOf(index),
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
          instants,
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
      still[index] = readKnot.scalarValue(laid, life.start, "right");
      return laid;
    },
  );
  const root = wantRoot
    ? layRoot(staging, body, life, bases, axes!, way, findings, curves, instants)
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
    ...followCouplings(staging, body, life, named, { coordinates, still }, (index, begin, end): void => {
      findings.push(openFit(nameOf(index), coordinateTolerance(rig, index, staging.staging.tolerance), begin, end));
    }, instants),
  };
}
