import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsWorkSharing } from "../../services/AutoMovieKinematicsWorkSharing";
import type { IBodyImage } from "./IBodyImage";
import type { IRootMap } from "./IRootMap";
import { REFLECTION } from "./REFLECTION";
import { carryingFrame } from "./carryingFrame";
import { indexPiecesByBody } from "./indexPiecesByBody";
import { mapRootCurve } from "./mapRootCurve";
import { prepareImages } from "./prepareImages";
import { refuseLeastWork } from "./refuseLeastWork";
import { sideOf } from "./sideOf";

/**
 * Turn the correction of one span into that of a span with equal content.
 *
 * A correction is a difference of the same numbers that the content compares, so it goes
 * the same way: its times by the delay and the pace, a coordinate by its factor, and a root
 * by the turns of space and of the symmetry. Places are not moved, since a difference has no
 * place.
 */
export function carrySolution(
  { staging, spans, pieces, copy, corrections, span: number }: AutoMovieKinematicsWorkSharing.ICarryProps,
  imageOf = prepareImages(),
  piecesByBody = indexPiecesByBody(pieces),
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
  const { multiply, identity } = AutoMovieGeometryQuaternion;
  const nothing: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const hand: 1 | -1 = copy.reflected ? -1 : 1;
  const [before, after]: readonly IAutoMovieMotionInterval[] = [
    spans[copy.span]!.interval,
    spans[number]!.interval,
  ];
  // The first body that moves decides the mirror of the frames, as where the content was written.
  const moving = new Set(spans[copy.span]!.unknowns.map(({ body }) => body));
  const { of: first, symmetry: shown } = copy.bodies.find(({ of }) => moving.has(of))!;
  const side: IAutoMovieQuaternion = shown < 0
    ? identity()
    : sideOf(staging.bodies[first]!.rig.rig.symmetries![shown]!.map);
  const images = new Map<number, IBodyImage | null>();
  const bodyMap = new Map<number, AutoMovieKinematicsWorkSharing.IImage>();
  for (const entry of copy.bodies) {
    bodyMap.set(entry.of, entry);
    images.set(entry.of, imageOf(staging.bodies[entry.of]!.rig, entry.symmetry, hand, side));
  }
  const world: IAutoMovieQuaternion = hand > 0
    ? copy.by.rotation
    : multiply(copy.by.rotation, REFLECTION);
  const invPace: number = 1 / copy.pace;
  const paceScales: readonly [number, number, number, number] = [
    1,
    invPace,
    invPace * invPace,
    invPace * invPace * invPace,
  ];

  let exact = Number.isFinite(copy.pace) && copy.pace > 0;
  const carried: IAutoMovieResolvedPieces[] = [];
  for (
    const { body, interval, holder, place, attitude, coordinates, still } of
    corrections
  ) {
    const named = bodyMap.get(body);
    const image: IBodyImage | null = images.get(body) ?? null;
    if (named === undefined || image === null) return refuse(body);
    const count: number = staging.bodies[named.body]!.rig.coordinates.length;
    const values: Float64Array = new Float64Array(count);
    const curves: (IAutoMovieStagedCurve | null)[] = new Array<IAutoMovieStagedCurve | null>(count).fill(null);
    for (let slot: number = 0; slot < named.from.length; ++slot) {
      const from: number = named.from[slot]!;
      const to: number = named.to[slot]!;
      const factor: number = image.factors[from]!;
      const curve: IAutoMovieStagedCurve | null = coordinates[from]!;
      values[to] = scale(still[from]!, factor);
      if (curve !== null) curves[to] = later(curve, factor);
    }
    const time: IAutoMovieMotionInterval = {
      start: secondOf(interval.start),
      end: secondOf(interval.end),
    };
    const left: IAutoMovieQuaternion | null = holder < 0
      ? world
      : turnIn(holder, body);
    if (left === null) return refuse(body);
    const targetHolder = holder < 0 ? -1 : holderAt(named.body, time);
    if (holder >= 0 && targetHolder < 0)
      return refuseLeastWork("AutoMovieKinematicsWorkSharing.carry", {
        kind: "reference",
        value: staging.bodies[named.body]!.id,
        expected: "One holding relation over the whole copied interval",
        reason: "The correction would change its reference frame during the copy.",
        fix: "Solve the receiving span in its own holding frames.",
      });
    const map: IRootMap = {
      hand,
      left,
      right: image.back,
      from: nothing,
      origin: nothing,
    };
    carried.push({
      body: named.body,
      interval: time,
      holder: targetHolder,
      coordinates: curves,
      still: values,
      place: place === null ? null : later(mapRootCurve(place, map)),
      attitude: attitude === null ? null : later(mapRootCurve(attitude, map)),
    });
  }
  if (!exact)
    return refuseLeastWork("AutoMovieKinematicsWorkSharing.carry", {
      kind: "uncalculated",
      value: copy.pace,
      expected: "A reversible change of correction times and rates",
      reason: "The span clock or a curve coefficient loses information under this change of pace.",
      fix: "Solve the receiving span on its own clock.",
    });
  return { success: true, value: carried };

  /** The ends of a span go onto the ends of the other to the last bit. */
  function secondOf(second: number): number {
    if (Object.is(second, before!.start)) return after!.start;
    if (Object.is(second, before!.end)) return after!.end;
    const result = after!.start + copy.pace * (second - before!.start);
    if (!Number.isFinite(result) || !Object.is(before!.start + (result - after!.start) / copy.pace, second))
      exact = false;
    return result;
  }

  function scale(value: number, factor: number): number {
    const result = value * factor;
    if (!Number.isFinite(result) || !Object.is(result / factor, value)) exact = false;
    return result;
  }

  /** A pass that lasts longer goes the same way with slopes that are less by as much. */
  function later(
    { kind, width, times, coefficients, terminal, repeats }: IAutoMovieStagedCurve,
    factor: number = 1,
  ): IAutoMovieStagedCurve {
    const outTimes: Float64Array = new Float64Array(times.length);
    for (let i: number = 0; i < times.length; ++i)
      outTimes[i] = secondOf(times[i]!);
    const s0: number = factor * paceScales[0];
    const s1: number = factor * paceScales[1];
    const s2: number = factor * paceScales[2];
    const s3: number = factor * paceScales[3];
    const outCoeffs: Float64Array = new Float64Array(coefficients.length);
    for (let i: number = 0; i < coefficients.length; i += 4) {
      outCoeffs[i] = scale(coefficients[i]!, s0);
      outCoeffs[i + 1] = scale(coefficients[i + 1]!, s1);
      outCoeffs[i + 2] = scale(coefficients[i + 2]!, s2);
      outCoeffs[i + 3] = scale(coefficients[i + 3]!, s3);
    }
    return {
      kind,
      width,
      times: outTimes,
      coefficients: outCoeffs,
      ...(terminal && { terminal: terminal.map((value) => scale(value, factor)) }),
      ...(repeats && { repeats: {
        count: repeats.count,
        rise: repeats.rise.map((value) => scale(value, factor)),
      } }),
    };
  }

  /** The turn of the link that holds the root into its image. */
  function turnIn(holder: number, body: number): IAutoMovieQuaternion | null {
    const carrier: IAutoMovieResolvedFrameFixed | null = carryingFrame(
      staging,
      holder,
      body,
    );
    return carrier === null
      ? null
      : (images.get(carrier.body)?.turns[carrier.link] ?? null);
  }

  function holderAt(
    body: number,
    { start, end }: IAutoMovieMotionInterval,
  ): number {
    const list: readonly IAutoMovieResolvedPieces[] | undefined =
      piecesByBody.get(body);
    if (list === undefined) return -1;
    for (let i: number = 0; i < list.length; ++i) {
      const one: IAutoMovieResolvedPieces = list[i]!;
      if (one.interval.start <= start && one.interval.end >= end && one.holder >= 0)
        return one.holder;
    }
    return -1;
  }

  function refuse(body: number): IAutoMovieStagingResult<never> {
    return refuseLeastWork("AutoMovieKinematicsWorkSharing.carry", {
      kind: "reference",
      value: staging.bodies[body]!.id,
      expected: "Corrections of the bodies of the shared span",
      reason: `The copy names no body for "${staging.bodies[body]!.id}", so its correction has no place here.`,
      fix: "Give the corrections of the span that the copy names.",
    });
  }
}
