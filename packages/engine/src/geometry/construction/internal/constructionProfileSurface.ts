import type {
  AutoMovieVector2Tuple,
  IAutoMovieConstructionProfileLoop,
  IAutoMovieConstructionProfilePiece,
  IAutoMovieConstructionProfileSource,
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftWorldJetWorld,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { overflowsBinary64 } from "../../../math/internal/overflowsBinary64";
import { AutoMovieEngineConstructionProfileTopology } from "../../AutoMovieEngineConstructionProfileTopology";
import { AutoMovieEngineLoftAdmissionError } from "../../AutoMovieEngineLoftAdmissionError";
import { loftWorldJet } from "./loftWorldJet";

/*
 * Exact world chart of one original interval, retained or in its actual
 * neighborhood.
 *
 * The default physical domain is the loop's retained metre interval converted
 * once to kernel mm. An explicit domain reads the same original curve/plane on
 * their actual supported neighborhood; it extends no function by fitting or
 * Taylor data. A complete periodic original permits its actual phase aliases.
 * Other piece charts retain their bounded normalized interval.
 */
export function constructionProfileSurface(
  source: IAutoMovieConstructionProfileSource,
  family: string,
  loop: IAutoMovieConstructionProfileLoop,
  piece: IAutoMovieConstructionProfilePiece,
  curve: IAutoMovieConstructionProfileSource.ICurve,
  originalDomain?: readonly [number, number],
): IAutoMovieSolidSurface {
  const domain: [number, number] =
    originalDomain === undefined
      ? [1000 * loop.domain[0], 1000 * loop.domain[1]]
      : [...originalDomain];
  const period: number | undefined =
    originalDomain === undefined
      ? AutoMovieEngineConstructionProfileTopology.period(loop, piece, curve)
      : curve.period === undefined
        ? undefined
        : curve.period / (piece.clock[1] - piece.clock[0]);
  // The upper bound detects overflow of this code's own period quotient, not
  // an invalid input.
  if (period !== undefined && (period <= 0 || period === Infinity))
    AutoMovieEngineLoftAdmissionError.refuse(
      "Original profile period is not representable in this piece clock.",
    );
  const factor: number = piece.direction * (piece.clock[1] - piece.clock[0]);
  function clock(station: number, phase: number): number {
    const value: number =
      piece.clock[piece.direction === 1 ? 0 : 1] + factor * phase;
    const outside: boolean =
      originalDomain === undefined
        ? period === undefined && (phase < 0 || phase > 1)
        : curve.period === undefined &&
          (value < curve.clock[0] || value > curve.clock[1]);
    if (station < domain[0] || station > domain[1] || outside)
      AutoMovieEngineLoftAdmissionError.refuse(
        `Original piece ${piece.id} query is outside its actual chart.`,
      );
    return value;
  }
  return {
    name: `${family}/${piece.id}`,
    domain,
    period,
    orientation: loop.surfaceOrientation ?? 1,
    point: (station: number, phase: number): [number, number, number] => {
      const local: AutoMovieVector2Tuple = curve.point(
        station,
        clock(station, phase),
      );
      const frame: IAutoMovieLoftSectionFrame = source.plane.axis.at(station);
      const point: [number, number, number] = [0, 1, 2].map(
        (k: number): number =>
          frame.origin[k]! + local[0] * frame.u[k]! + local[1] * frame.v[k]!,
      ) as [number, number, number];
      // Detects overflow of this code's own placement, not an invalid input.
      if (point.some(overflowsBinary64))
        AutoMovieEngineLoftAdmissionError.refuse(
          `Original piece ${piece.id} point is not representable in world millimetres.`,
        );
      return point;
    },
    jet: (station: number, phase: number): IAutoMovieSolidSurface.IJet => {
      const local: IAutoMovieConstructionProfileSource.IJet | null = curve.jet(
        station,
        clock(station, phase),
      );
      if (local === null)
        AutoMovieEngineLoftAdmissionError.refuse(
          `Original piece ${piece.id} has unavailable physical total2.`,
        );
      const frame: ReturnType<NonNullable<typeof source.plane.axis.jet>> =
        source.plane.axis.jet?.(station) ?? null;
      if (frame === null)
        AutoMovieEngineLoftAdmissionError.refuse(
          "Original profile requires actual complete plane2.",
        );
      const rows: number[][] = [frame!.value, frame!.first, frame!.second].map(
        frameRow,
      );
      const scaled: IAutoMovieConstructionProfileSource.IJet = {
        ...local!,
        t: scale(local!.t, factor),
        st: scale(local!.st, factor),
        tt: scale(local!.tt, factor * factor),
      };
      const world: IAutoMovieLoftWorldJetWorld = loftWorldJet(scaled, rows);
      const normal: number[] = [
        world.s[1] * world.t[2] - world.s[2] * world.t[1],
        world.s[2] * world.t[0] - world.s[0] * world.t[2],
        world.s[0] * world.t[1] - world.s[1] * world.t[0],
      ];
      const size: number = Math.hypot(...normal);
      if (size === 0)
        AutoMovieEngineLoftAdmissionError.refuse(
          `Original piece ${piece.id} has no regular world chart at this query.`,
        );
      return {
        p: world.p,
        u: world.s,
        v: world.t,
        uu: world.ss,
        uv: world.st,
        vv: world.tt,
      };
    },
  };
}

/*
 * Copy actual frame value/first/second operands without manufacturing absent
 * data.
 */
function frameRow(frame: IAutoMovieLoftSectionFrame): number[] {
  return [...frame.origin, ...frame.u, ...frame.v];
}

/*
 * Actual affine clock scaling applies only to the corresponding derivative
 * order.
 */
function scale(
  value: AutoMovieVector2Tuple,
  factor: number,
): AutoMovieVector2Tuple {
  return [factor * value[0], factor * value[1]];
}
