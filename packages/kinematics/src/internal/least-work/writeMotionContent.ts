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

import { coverTime } from "../curve-writing/coverTime";
import type { IBodyImage } from "./IBodyImage";
import type { IContent } from "./IContent";
import type { IProblemNames } from "./IProblemNames";
import type { IProblemView } from "./IProblemView";
import type { IRootMap } from "./IRootMap";
import type { ISpanProblem } from "./ISpanProblem";
import { carryingFrame } from "./carryingFrame";
import { imageValue } from "./imageValue";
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
    if (place === null || attitude === null)
      return place === null && attitude === null && writeStanding();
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
    const reverse: IRootMap = {
      hand: map.hand,
      left: inverse(map.left),
      right: inverse(map.right),
      origin: map.from,
      from: map.origin,
    };
    writeMapped(coverTime(place, time), "m", map, reverse);
    writeMapped(coverTime(attitude, time), "share", map, reverse);
    return true;
  }

  // A translation can round two distinct world coordinates to one local
  // value. When inversion loses a bit, also compare the original curve
  // and the transform that produced this local representation.
  function writeMapped(
    original: IAutoMovieStagedCurve,
    unit: AutoMovieStagingUnit,
    map: IRootMap,
    reverse: IRootMap,
  ): void {
    const mapped = mapRootCurve(original, map);
    writeCurve(mapped, unit, 1);
    const restored = mapRootCurve(mapped, reverse);
    if (original.coefficients.every((value, i) => Object.is(value, restored.coefficients[i])) &&
      (!original.terminal || original.terminal.every((value, i) => Object.is(value, restored.terminal?.[i]))))
      return;
    content.text("original", map.hand);
    content.place(map.from);
    content.place(map.origin);
    content.attitude(map.left);
    content.attitude(map.right);
    writeCurve(original, unit, 1);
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
        writeCurve(coverTime(curve, time), unit, factors[coordinate]!);
      else {
        content.text("rests");
        content.values(
          unit,
          imageValue(factors[coordinate]!, (one?.still ?? start?.values)?.[coordinate] ?? rest),
        );
      }
    }
    return true;
  }

  function writeCurve(
    { kind, width, times, coefficients, terminal }: IAutoMovieStagedCurve,
    unit: AutoMovieStagingUnit,
    factor: number,
  ): void {
    content.text("curve", kind, width, times.length);
    if (terminal) {
      content.text("terminal");
      for (const value of terminal) content.values(unit, imageValue(factor, value));
    }
    for (let piece: number = 0; piece < times.length - 1; ++piece) {
      const length: number = times[piece + 1]! - times[piece]!;
      content.second(times[piece]!);
      for (let part: number = 0; part < width; ++part)
        for (let power: number = 0; power < 4; ++power) {
          const value = imageValue(factor, coefficients[4 * (width * piece + part) + power]!);
          const scale: number = AutoMovieGeometryMath.pow(length, power);
          const local: number = value * scale;
          if (scale > 0 && Object.is(local / scale, value)) content.values(unit, local);
          else {
            content.text("unscaled", length);
            content.values(unit, value);
          }
        }
    }
    content.second(times[times.length - 1]!);
  }
}
