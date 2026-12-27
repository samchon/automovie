import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHairTie,
} from "@automovie/interface";

import type { IHumanHairShell } from "../scalp-hair/IHumanHairShell";
import type { IHumanHairBody } from "./IHumanHairBody";
import { dropHumanHair } from "./dropHumanHair";

/**
 * Lay the middle line of a gathered tail: hanging from its tie, or wound to a bun.
 *
 * A bun's coils lie on each other and close toward its end.
 *
 * @param tie Tie.
 * @param aim Unit direction of the tie.
 * @param length Length of the tail, metres.
 * @param shell Skin of the head.
 * @param body Body under it.
 * @param points Points of the line.
 */
export function layHumanHairTail(
  tie: IAutoMovieHumanHairTie,
  aim: AutoMovieVector3Tuple,
  length: number,
  shell: IHumanHairShell,
  body: IHumanHairBody,
  points: number,
): Float64Array {
  const path: Float64Array = new Float64Array(3 * points);
  const far: number = shell.radius(...aim) + tie.off / 1000;
  const thick: number = tie.tail / 1000;
  const step: number = length / (points - 1);
  for (let axis: number = 0; axis < 3; ++axis) path[axis] = far * aim[axis]!;
  if (tie.bun === null) {
    // A high tail stands up from its tie, and a low one turns down at once.
    const heading: Float64Array = Float64Array.from([
      aim[0],
      aim[1] - (1 - aim[1]),
      aim[2],
    ]);
    const size: number = AutoMovieGeometryMath.hypot(heading[0]!, heading[1]!, heading[2]!) ||
      1;
    for (let axis: number = 0; axis < 3; ++axis) heading[axis]! /= size;
    const out: number = Math.min(
      points,
      1 + Math.max(1, Math.round(1.2 * thick * Math.max(0.3, aim[1]) / step)),
    );
    for (let at: number = 3; at < 3 * out; ++at)
      path[at] = path[at -
      3]! + step * heading[at %
      3]!;
    if (out < points)
      dropHumanHair(path, out, step, heading, shell, body, 1.05 * thick, 0, 0);
    return path;
  }
  // Two axes of the bun's plane.
  const flat: number = Math.max(
    1e-6,
    AutoMovieGeometryMath.hypot(aim[0], aim[2]),
  );
  const across: AutoMovieVector3Tuple = [-aim[2] / flat, 0, aim[0] / flat];
  const up: AutoMovieVector3Tuple = [
    aim[1] * across[2] - aim[2] * across[1],
    aim[2] * across[0] - aim[0] * across[2],
    aim[0] * across[1] - aim[1] * across[0],
  ];
  const wide: number = tie.bun / 1000;
  let turn: number = 0;
  for (let k: number = 1; k < points; ++k) {
    const coil: number = turn / (2 * Math.PI);
    const radius: number = wide *
      Math.max(0.12, Math.min(1, 6 * coil) * (1 - 0.42 * Math.max(0, coil - 0.8)));
    turn += step / Math.max(radius, 0.35 * wide);
    const height: number = thick * (0.5 + 0.85 * Math.min(2.4, coil));
    const [ahead, aside]: [number, number] = [
      radius * AutoMovieGeometryMath.cos(turn),
      radius * AutoMovieGeometryMath.sin(turn),
    ];
    for (let axis: number = 0; axis < 3; ++axis)
      path[3 * k +
        axis] =
        path[axis]! + height * aim[axis]! + ahead * across[axis]! + aside * up[axis]!;
  }
  return path;
}
