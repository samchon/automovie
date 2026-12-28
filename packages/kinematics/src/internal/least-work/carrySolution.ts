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
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
  const { multiply, identity } = AutoMovieGeometryQuaternion;
  const nothing: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const hand: 1 | -1 = copy.reflected ? -1 : 1;
  const [before, after]: readonly IAutoMovieMotionInterval[] = [
    spans[copy.span]!.interval,
    spans[number]!.interval,
  ];
  // The first body that moves decides the mirror of the frames, as where the content was written.
  const { of: first, symmetry: shown } = copy.bodies.find(({ of }): boolean =>
    spans[copy.span]!.unknowns.some(({ body }): boolean => body === of),
  )!;
  const side: IAutoMovieQuaternion = shown < 0
    ? identity()
    : sideOf(staging.bodies[first]!.rig.rig.symmetries![shown]!.map);
  const imageOf = prepareImages();
  const images: Map<number, IBodyImage | null> = new Map(
    copy.bodies.map(({ of, symmetry }): [number, IBodyImage | null] => [
      of,
      imageOf(staging.bodies[of]!.rig, symmetry, hand, side),
    ]),
  );
  const world: IAutoMovieQuaternion = hand > 0
    ? copy.by.rotation
    : multiply(copy.by.rotation, REFLECTION);
  const bodyMap: Map<number, AutoMovieKinematicsWorkSharing.IImage> = new Map(
    copy.bodies.map((entry) => [entry.of, entry]),
  );
  const piecesByBody: ReadonlyMap<number, readonly IAutoMovieResolvedPieces[]> =
    indexPiecesByBody(pieces);
  const invPace: number = 1 / copy.pace;
  const paceScales: readonly [number, number, number, number] = [
    1,
    invPace,
    invPace * invPace,
    invPace * invPace * invPace,
  ];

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
    const curves: (IAutoMovieStagedCurve | null)[] = Array.from(
      { length: count },
      () => null,
    );
    for (const [slot, from] of named.from.entries()) {
      const to: number = named.to[slot]!;
      const factor: number = image.factors[from]!;
      const curve: IAutoMovieStagedCurve | null = coordinates[from]!;
      values[to] = factor * still[from]!;
      if (curve !== null)
        curves[to] = later({ ...curve, coefficients: curve.coefficients.map((
        one: number,
      ): number => factor * one) });
    }
    const time: IAutoMovieMotionInterval = {
      start: secondOf(interval.start),
      end: secondOf(interval.end),
    };
    const left: IAutoMovieQuaternion | null = holder < 0
      ? world
      : turnIn(holder, body);
    if (left === null) return refuse(body);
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
      holder: holder < 0 ? -1 : holderAt(named.body, time),
      coordinates: curves,
      still: values,
      place: place === null ? null : later(mapRootCurve(place, map)),
      attitude: attitude === null ? null : later(mapRootCurve(attitude, map)),
    });
  }
  return { success: true, value: carried };

  /** The ends of a span go onto the ends of the other to the last bit. */
  function secondOf(second: number): number {
    if (second === before!.start) return after!.start;
    return second === before!.end
      ? after!.end
      : after!.start + copy.pace * (second - before!.start);
  }

  /** A pass that lasts longer goes the same way with slopes that are less by as much. */
  function later(
    { kind, width, times, coefficients }: IAutoMovieStagedCurve,
  ): IAutoMovieStagedCurve {
    return {
      kind,
      width,
      times: times.map(secondOf),
      coefficients: coefficients.map(
        (one: number, slot: number): number => one * paceScales[slot & 3]!,
      ),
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
      if (one.interval.start < end && one.interval.end > start && one.holder >= 0)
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
