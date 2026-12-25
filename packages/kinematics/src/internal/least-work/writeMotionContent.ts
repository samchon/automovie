import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IBodyImage } from "./IBodyImage";
import type { IContent } from "./IContent";
import type { IProblemNames } from "./IProblemNames";
import type { IProblemView } from "./IProblemView";
import type { IRootMap } from "./IRootMap";
import type { ISpanProblem } from "./ISpanProblem";
import { carryingFrame } from "./carryingFrame";
import { cutCurve } from "./cutCurve";
import { mapRootCurve } from "./mapRootCurve";
import { numbersInOrder } from "./numbersInOrder";
import { partedOver } from "./partedOver";
import { standingFrame } from "./standingFrame";
import { writeRootContent } from "./writeRootContent";

/**
 * Write how a body moves in the time of the span: the curve of every coordinate and of the
 * root that is read, and the value of all that rests. `false` when its place is not known,
 * or when a link of it is off, because no pass repeats that.
 *
 * Each power of a cubic is written times that power of the length of its piece, so the
 * numbers are lengths, angles and shares, and a slower pass of the same way has the same.
 */
export function writeMotionContent(
  content: IContent,
  view: IProblemView,
  { body, root }: ISpanProblem.IBody,
): boolean {
  const { props: { staging, pieces }, problem: { span: { interval } }, frame, image, names } = view;
  const { inverse, multiply } = AutoMovieGeometryQuaternion;
  const { rig, start } = staging.bodies[body]!;
  const { factors, back }: IBodyImage = image.bodies.get(body)!;
  const own: IProblemNames = names.get(body)!;
  const during: readonly IAutoMovieResolvedPieces[] = pieces.filter(
    (one): boolean => one.body === body && one.interval.start < interval.end && one.interval.end > interval.start,
  );
  if (during.length === 0)
    return (!root ||
    writeStanding()) &&
    writeValues(null, interval);
  if (during.some((one) => partedOver(one, interval).length > 0)) return false;
  for (const one of during) {
    const time: IAutoMovieMotionInterval = {
      start: Math.max(one.interval.start, interval.start),
      end: Math.min(one.interval.end, interval.end),
    };
    content.text("during");
    content.second(time.start);
    content.second(time.end);
    if (root && !writeRoot(one, time)) return false;
    writeValues(one, time);
  }
  return true;

  function writeRoot(
    { holder, place, attitude }: IAutoMovieResolvedPieces,
    time: IAutoMovieMotionInterval,
  ): boolean {
    if (place === null || attitude === null) return writeStanding();
    const map: IRootMap | null = holder < 0
      ? {
          hand: image.hand,
          left: multiply(image.side, inverse(frame.rotation)),
          right: back,
          from: frame.position,
          origin: { x: 0, y: 0, z: 0 },
        }
      : heldMap(holder);
    if (map === null) return false;
    writeCurve(
      mapRootCurve(cutCurve(place, time.start, time.end), map),
      "m",
      1,
    );
    writeCurve(
      mapRootCurve(cutCurve(attitude, time.start, time.end), map),
      "share",
      1,
    );
    return true;
  }

  /** A held root is stated in the axes of a link of its holder. */
  function heldMap(holder: number): IRootMap | null {
    const carrier: IAutoMovieResolvedFrameFixed | null = carryingFrame(
      staging,
      holder,
      body,
    );
    const named: IProblemNames | undefined = carrier === null
      ? undefined
      : names.get(carrier.body);
    const link: number | undefined = named?.links.get(carrier?.link ?? -1);
    if (carrier === null || named === undefined || link === undefined)
      return null;
    const { turns, origins }: IBodyImage = image.bodies.get(carrier.body)!;
    content.text("held", named.place, link);
    return {
      hand: image.hand,
      left: turns[carrier.link]!,
      right: back,
      from: { x: 0, y: 0, z: 0 },
      origin: origins[carrier.link]!,
    };
  }

  function writeStanding(): boolean {
    const stands: IAutoMovieRigidTransform | null = standingFrame(staging, {
      type: "fixed",
      body,
      link: 0,
      site: -1,
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: AutoMovieGeometryQuaternion.identity(),
      },
    });
    if (stands === null) return false;
    content.text("stands");
    writeRootContent(content, view, body, stands);
    return true;
  }

  function writeValues(
    one: IAutoMovieResolvedPieces | null,
    time: IAutoMovieMotionInterval,
  ): boolean {
    for (const coordinate of numbersInOrder(own.coordinates)) {
      const { unit, rest } = rig.coordinates[coordinate]!;
      const curve: IAutoMovieStagedCurve | null = one?.coordinates[coordinate] ??
        null;
      if (curve !== null)
        writeCurve(cutCurve(curve, time.start, time.end), unit, factors[coordinate]!);
      else {
        content.text("rests");
        content.values(
          unit,
          factors[coordinate]! * ((one?.still ?? start?.values)?.[coordinate] ?? rest),
        );
      }
    }
    return true;
  }

  function writeCurve(
    { width, times, coefficients }: IAutoMovieStagedCurve,
    unit: AutoMovieStagingUnit,
    factor: number,
  ): void {
    content.text("curve");
    for (let piece: number = 0; piece < times.length - 1; ++piece) {
      const length: number = times[piece + 1]! - times[piece]!;
      // What is shorter than a step of time would be one more piece on one of two equal ways.
      if (
        length <
        (interval.end -
        interval.start) * AutoMovieGeometryMath.pow(2, -24)
      )
        continue;
      content.second(times[piece]!);
      for (let part: number = 0; part < width; ++part)
        for (let power: number = 0; power < 4; ++power)
          content.values(unit, factor * coefficients[4 * (width * piece + part) + power]! * AutoMovieGeometryMath.pow(length, power));
    }
  }
}
