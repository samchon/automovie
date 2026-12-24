import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsFrameVariation } from "../../services/AutoMovieKinematicsFrameVariation";
import type { IRowBound } from "./IRowBound";
import type { ISampled } from "./ISampled";
import { seeFrame } from "./seeFrame";

/**
 * Bound the rates of a distance or an angle that a goal measures between two frames, or say
 * what is missing.
 *
 * A distance along a direction changes as the place does. A free distance `d` has at most
 * the second rate of the place and the square of its speed over the least `d`. A free angle
 * `t` turns no faster than the frames and has at most the second rate of the axes and the
 * square of their speed, both over the least `sin t`. An angle about an axis moves as the
 * part of the second axis square to it, whose length `L` divides the first rates and whose
 * square divides the products.
 *
 * Such an angle comes back after a whole turn, and the value nearest to its range is read.
 * Where the frames can turn half around between both ends, or where both values lie farther
 * apart than they can turn, the angle has no bound, so the time is cut shorter there.
 */
export function measureBound(
  props: AutoMovieKinematicsBaseChecking.IProps,
  number: number,
  { place, axes }: AutoMovieKinematicsFrameVariation.IVariation,
  [first, last]: readonly [ISampled, ISampled],
): IRowBound | string {
  const { statement, frames }: IAutoMovieResolvedStatement = props.staging.statements[number]!;
  const seconds: number = last.second - first.second;
  const [from, to]: readonly [number, number] = [
    first.rows[0]!.value,
    last.rows[0]!.value,
  ];
  const measure = statement.type === "goal" && statement.aim.type === "measure"
    ? statement.aim.measure
    : null;
  if (measure?.type === "distance") {
    if (measure.along !== undefined)
      return { first: place[0]!, second: place[1]!, fourth: place[3]!, asked: null };
    const least: number = (from + to - seconds * place[0]!) / 2;
    return {
      first: place[0]!,
      second: least > 0 ? place[1]! + (place[0]! * place[0]!) / least : Infinity,
      fourth: Infinity,
      asked: null,
    };
  }
  if (measure?.type !== "angle")
    return `The measure "${measure?.type}" is not bounded over time here.`;

  const degree: number = AutoMovieGeometryMath.degrees(1);
  const speed: number = axes[0]!;
  if (measure.about === undefined) {
    const [low, high] = [from + to - seconds * speed * degree, from + to + seconds * speed * degree].map(
      (twice: number): number => (twice / 2) * AutoMovieGeometryMath.radians(1),
    );
    // Between two angles below half a turn the sine is least at one of them.
    const sine: number = low! > 0 && high! < Math.PI
      ? Math.min(
          AutoMovieGeometryMath.sin(low!),
          AutoMovieGeometryMath.sin(high!),
        )
      : 0;
    return {
      first: speed * degree,
      second: sine > 0 ? ((axes[1]! + speed * speed) / sine) * degree : Infinity,
      fourth: Infinity,
      asked: null,
    };
  }

  const { about, axisB } = measure;
  const lengthAt = (
    second: number,
    side: AutoMovieCompilerSide,
  ): number | string => {
    const seen = seeFrame(
      props,
      number,
      [frames[0]!, frames[1]!],
      second,
      side,
    );
    if (typeof seen === "string") return seen;
    const { cross, length } = AutoMovieGeometryVector3;
    return length(
      cross(
        about,
        AutoMovieGeometryQuaternion.rotateVector(seen.at.rotation, axisB),
      ),
    );
  };
  const begin: number | string = lengthAt(first.second, "right");
  if (typeof begin === "string") return begin;
  const end: number | string = lengthAt(last.second, "left");
  if (typeof end === "string") return end;
  const least: number = (begin + end - seconds * speed) / 2;
  const turning: number = least > 0 ? (speed / least) * degree : Infinity;
  if (
    seconds * turning >= 180 ||
    Math.abs(to - from) > seconds * turning + first.rows[0]!.tolerance
  )
    return { first: Infinity, second: Infinity, fourth: Infinity, asked: null };
  return {
    first: turning,
    second: (axes[1]! / least + (2 * speed * speed) / (least * least)) * degree,
    fourth: Infinity,
    asked: null,
  };
}
