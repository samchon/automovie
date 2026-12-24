import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRotationVectorOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieDirection,
  IAutoMovieDirections,
} from "@automovie/interface";

const RADIAN: number = Math.PI / 180;

/**
 * Read how far a turn is from those that a hold admits.
 *
 * Unit quaternions lie on a sphere, on which two turns stand half their angle apart. A
 * turn that is held at 0 in some directions lies where those parts of its quaternion are
 * 0, so the length of these parts is the sine of half the angle to the nearest admitted
 * turn. Where one direction has a range and the two others are held at 0, the admitted
 * turns are an arc of a great circle, and the way beside the arc is added. Where all three
 * are held it is one turn.
 *
 * @returns A function that gives the sine of half the missing angle in parts whose length
 *   counts, none of them where nothing is held, or `null` when these directions have no
 *   such form.
 */
export function readTurnHold(
  hold: IAutoMovieDirections,
): ((
  turn: Float64Array,
) => readonly number[]) | null {
  const bounds: (readonly [number, number])[] = [];
  for (const name of ["turnX", "turnY", "turnZ"] as const) {
    const bound: readonly [number, number] | null = boundsOf(hold[name]);
    if (bound === null) return null;
    bounds.push(bound);
  }
  const still: readonly number[] = [0, 1, 2].filter((axis) =>
    bounds[axis]!.every((value) => value === 0),
  );
  const other: readonly number[] = [0, 1, 2].filter(
    (axis) => !still.includes(axis) && bounds[axis]!.some((value) => Math.abs(value) < Infinity),
  );
  if (other.length === 0)
    return (turn) => still.map((axis) => near(turn) * turn[axis]!);
  if (bounds.every(([least, most]) => least === most)) {
    const [x, y, z] = bounds.map(
      ([value]) => value * RADIAN,
    ) as [number, number, number];
    const back: Float64Array = new Float64Array(4);
    AutoMovieGeometryRotationVectorOperations.turnOfVector(-x, -y, -z, back, 0);
    return (turn) => {
      const left: Float64Array = new Float64Array(4);
      AutoMovieGeometryRotationVectorOperations.multiplyTurns(
        back,
        0,
        turn,
        0,
        left,
        0,
      );
      return [0, 1, 2].map((axis) => near(left) * left[axis]!);
    };
  }
  if (other.length > 1 || still.length < 2) return null;
  const [axis] = other as [number];
  // A component of a rotation vector lies within half a turn to both sides.
  const [least, most] = [
    Math.max(bounds[axis]![0] * RADIAN, -Math.PI),
    Math.min(bounds[axis]![1] * RADIAN, Math.PI),
  ];
  return (turn) => {
    const around: number = 2 *
      AutoMovieGeometryMath.atan2(turn[axis]!, turn[3]!);
    const beyond: number = around -
      least -
      2 * Math.PI * Math.floor((around - least) / (2 * Math.PI));
    const over: number = beyond - (most - least);
    const past: number = over <= 0
      ? 0
      : over < 2 * Math.PI - beyond
        ? over
        : beyond - 2 * Math.PI;
    return [
      ...still.map((one) => near(turn) * turn[one]!),
      AutoMovieGeometryMath.hypot(turn[axis]!, turn[3]!) * AutoMovieGeometryMath.sin(past / 2),
    ];
  };

  /** A quaternion and its negative are one turn. */
  function near(turn: Float64Array): number {
    return turn[3]! < 0 ? -1 : 1;
  }

  /** The least and the greatest value in degrees. An absent direction is held at 0. */
  function boundsOf(
    direction: IAutoMovieDirection | undefined,
  ): readonly [number, number] | null {
    if (direction === undefined) return [0, 0];
    if (direction.type === "open") return [-Infinity, Infinity];
    if (direction.type === "held")
      return typeof direction.value === "number" ? [direction.value, direction.value] : null;
    if (direction.type !== "bounded") return null;
    const { least, most } = direction;
    if (
      (least !== undefined &&
      typeof least !== "number") ||
      (most !== undefined &&
      typeof most !== "number")
    )
      return null;
    return [
      least === undefined ? -Infinity : least,
      most === undefined ? Infinity : most,
    ];
  }
}
