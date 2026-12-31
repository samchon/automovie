import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieTolerance,
} from "@automovie/interface";

import type { IPlaceState } from "../least-work/IPlaceState";
import { carryingFrame } from "../least-work/carryingFrame";
import { chainCurves } from "../least-work/chainCurves";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import { fitCurve } from "../least-work/fitCurve";
import { knotCurve } from "../least-work/knotCurve";
import { placeSeenFrom } from "../least-work/placeSeenFrom";
import { readKnot } from "../least-work/readKnot";
import type { IRollView } from "./IRollView";
import { REST_VELOCITY } from "./REST_VELOCITY";
import { placeFixed } from "./placeFixed";
import { slopeRows } from "./slopeRows";
import { staysNear } from "./staysNear";

/**
 * Write what rolling adds to a body as corrections of its pieces, or say what is missing.
 *
 * Between two steps runs a cubic through what was reached, and as few cubics as the tolerance
 * allows are kept.
 *
 * @param props.stretches The body at every step, apart from knot to knot of its movement.
 * @param props.led Coordinates that rolling moves.
 * @param props.movesRoot Whether it moves the root.
 * @param props.jumps Seconds at which something is taken over, so that the curves are written
 *   apart.
 * @param props.reach Greatest distance of a touch from what turns it, metres.
 */
export function writeRolled({
  staging,
  pieces,
  body,
  stretches,
  led,
  movesRoot,
  jumps,
  reach,
  tolerance = staging.staging.tolerance,
}: {
  readonly staging: IAutoMovieResolvedStaging;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly body: number;
  readonly stretches: readonly (readonly IRollView[])[];
  readonly led: ReadonlySet<number>;
  readonly movesRoot: boolean;
  readonly jumps: ReadonlySet<number>;
  readonly reach: number;
  readonly tolerance?: IAutoMovieTolerance;
}): readonly IAutoMovieResolvedPieces[] | string {
  const { rig } = staging.bodies[body]!;
  const { distance, angle, time } = tolerance;
  const { degrees, radians } = AutoMovieGeometryMath;
  const corrections: IAutoMovieResolvedPieces[] = [];
  for (const entry of pieces.filter((one): boolean => one.body === body)) {
    const parts: (readonly IRollView[])[][] = [];
    const { start, end } = entry.interval;
    // walkRolling supplies stretches in time order. Pieces can arrive in any order.
    let low = 0;
    let high = stretches.length;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if (stretches[middle]![0]!.second < start) low = middle + 1;
      else high = middle;
    }
    for (let index = low; index < stretches.length; ++index) {
      const stretch = stretches[index]!;
      const first: number = stretch[0]!.second;
      if (first > end || stretch.at(-1)!.second > end) break;
      if (parts.length === 0 || jumps.has(first)) parts.push([stretch]);
      else parts.at(-1)!.push(stretch);
    }
    for (const part of parts) {
      const borders: readonly number[] = [
        part[0]![0]!.second,
        ...part.map((one): number => one.at(-1)!.second),
      ];
      const fit = (
        kind: IAutoMovieStagedCurve["kind"],
        read: (
          view: IRollView,
          side: AutoMovieCompilerSide,
        ) => readonly number[],
        tolerance: number,
      ): IAutoMovieStagedCurve => {
        const dense: IAutoMovieStagedCurve = chainCurves(
          part.map((views): IAutoMovieStagedCurve => {
            const seconds: readonly number[] = views.map(
              ({ second }): number => second,
            );
            const rows: readonly (readonly number[])[] = views.map(
              (view, index: number) =>
                read(view, index === views.length - 1 ? "left" : "right"),
            );
            const rates: readonly (readonly number[])[] = slopeRows(
              seconds,
              rows,
            );
            return knotCurve(
              kind,
              seconds.map((second: number, index: number) => ({
                second,
                value: rows[index]!,
                rate: rates[index]!,
              })),
            );
          }),
        );
        const few: IAutoMovieStagedCurve | string = fitCurve(
          kind,
          (second, side) => readKnot(dense, second, side),
          borders,
          tolerance,
          time,
        );
        // The fit compares three places of a piece, so the whole of it is compared here.
        return typeof few === "string" || !staysNear(dense, few, tolerance) ? dense : few;
      };

      const coordinates: readonly (IAutoMovieStagedCurve | null)[] =
        rig.coordinates.map(
          ({ unit }, coordinate: number): IAutoMovieStagedCurve | null => {
            if (!led.has(coordinate)) return null;
            const near: number = coordinateTolerance(rig, coordinate, {
              distance,
              angle,
              time,
            });
            const curve: IAutoMovieStagedCurve = fit(
              "scalar",
              ({ added }) => [added[coordinate]!],
              Math.min(
                near,
                unit === "deg" ? degrees(distance / reach) : distance,
              ) / 4,
            );
            return curve.coefficients.every(
              (one: number): boolean => one === 0,
            )
              ? null
              : curve;
          },
        );
      const written = {
        body,
        interval: { start: borders[0]!, end: borders.at(-1)! },
        holder: entry.holder,
        still: new Float64Array(rig.coordinates.length),
      };
      if (coordinates.some((one): boolean => one !== null))
        corrections.push({
          ...written,
          place: null,
          attitude: null,
          coordinates,
        });
      if (!movesRoot || entry.place === null || entry.attitude === null)
        continue;
      let missing: string | null = null;
      const less = (
        name: "place" | "attitude",
        { root, second }: IRollView,
        side: AutoMovieCompilerSide,
      ): readonly number[] => {
        const there: IAutoMovieRigidTransform | string = seenFromHolder(
          entry,
          root,
          second,
          side,
        );
        if (typeof there === "string") {
          missing = there;
          return name === "place" ? [0, 0, 0] : [0, 0, 0, 0];
        }
        const own: readonly number[] = readKnot(
          entry[name]!,
          second,
          side,
        ).value;
        const { x, y, z } = there[name === "place" ? "position" : "rotation"];
        return [x, y, z, ...(name === "place" ? [] : [there.rotation.w])].map(
          (value: number, index: number): number => value - own[index]!,
        );
      };
      const place: IAutoMovieStagedCurve = fit(
        "place",
        (view, side) => less("place", view, side),
        distance / 4,
      );
      // The four numbers of two attitudes are half of the angle between them apart. They are a
      // difference and no attitude, so none of them may change its sign.
      const attitude: IAutoMovieStagedCurve = fit(
        "scalar",
        (view, side) => less("attitude", view, side),
        Math.min(radians(angle), distance / reach) / 8,
      );
      if (missing !== null) return missing;
      corrections.push({
        ...written,
        place,
        attitude: { ...attitude, kind: "attitude" },
        coordinates: coordinates.map((): null => null),
      });
    }
  }
  return corrections;

  /** The root in the axes in which the curves of an entry are written. */
  function seenFromHolder(
    { holder }: IAutoMovieResolvedPieces,
    root: IAutoMovieRigidTransform,
    second: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieRigidTransform | string {
    if (holder < 0) return root;
    const frame: IAutoMovieResolvedFrameFixed | null = carryingFrame(
      staging,
      holder,
      body,
    );
    if (frame === null)
      return `Relation ${holder} names no link that carries it.`;
    const still: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.identity();
    const around: IPlaceState | string = placeFixed(
      staging,
      pieces,
      {
        ...frame,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: still },
      },
      second,
      side,
    );
    return typeof around === "string"
      ? around
      : placeSeenFrom(around, { at: root, velocity: REST_VELOCITY }).at;
  }
}
