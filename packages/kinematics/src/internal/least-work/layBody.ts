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
import type { IRootAxes } from "./IRootAxes";
import { coordinateFreedom } from "./coordinateFreedom";
import { coordinateTolerance } from "./coordinateTolerance";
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
  way: IAutoMovieResolvedPieces | null,
  findings: StagedFinding[],
): IAutoMovieResolvedPieces {
  const { staging, schedule } = ground;
  const { id, rig, start, from, to } = staging.bodies[body]!;
  const second = (moment: number): number => (Number.isNaN(
    schedule.seconds[moment]!,
  )
    ? schedule.seconds[1]!
    : schedule.seconds[moment]!);
  const life: IAutoMovieMotionInterval = {
    start: second(from),
    end: second(to),
  };
  const axes: IRootAxes = rootAxes(ground, body, way, life.start);
  const bases: IBodyBases = readBases(staging, schedule, body, axes, findings);

  const still: Float64Array = Float64Array.from(
    rig.coordinates,
    (one, index: number): number => start?.values[index] ?? one.rest,
  );
  const coordinates: (IAutoMovieStagedCurve | null)[] = rig.coordinates.map(
    (one, index: number): IAutoMovieStagedCurve | null => {
      const stated = statedStart(staging, body, index);
      const freedom: IAutoMovieRigFreedom | null = coordinateFreedom(rig, index);
      const laid = layTrack(
        {
          name: `${id} ${one.of}${one.axis === null ? "" : ` ${one.axis}`}`,
          kind: "scalar",
          life,
          value: stated.value ? [start!.values[index]!] : null,
          rate: stated.rate ? [start!.rates[index]!] : null,
          open: !stated.rate,
          limits: {
            speed: freedom?.speed ?? null,
            acceleration: freedom?.acceleration ?? null,
          },
          tolerance: coordinateTolerance(rig, index, staging.staging.tolerance),
          time: staging.staging.tolerance.time,
          uses: bases.coordinates[index]!,
        },
        findings,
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
  const root = layRoot(staging, body, life, bases, axes, way, findings);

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
