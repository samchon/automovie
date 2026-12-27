import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanHairShell } from "../scalp-hair/IHumanHairShell";

/**
 * Choose the skin that one hair lies on.
 *
 * The shell of a head bridges the ears, so that long hair passes over them. A
 * hair beside an ear that is too short to climb onto it lies on the skin at its
 * own root instead, or it would stand straight out toward the ear's rim.
 *
 * @param shell Skin of the head, ears included.
 * @param root Root from the centre of the head, metres.
 * @param length Way from the root to the end of the hair, metres.
 */
export function fitHumanHairShell(
  shell: IHumanHairShell,
  root: ArrayLike<number>,
  length: number,
): IHumanHairShell {
  const own: number = AutoMovieGeometryMath.hypot(root[0]!, root[1]!, root[2]!);
  if (length >= CLIMB * (shell.radius(root[0]!, root[1]!, root[2]!) -
    own))
    return shell;
  const radius = (x: number, y: number, z: number): number => Math.min(
    own,
    shell.radius(x, y, z),
  );
  return {
    base: shell.base,
    radius,
    clear(points: Float64Array, at: number, margin: number): void {
      const [x, y, z]: number[] = [
        points[at]!,
        points[at + 1]!,
        points[at + 2]!,
      ];
      const grow: number = Math.max(
        1,
        (radius(x!, y!, z!) + margin) / Math.max(1e-6, AutoMovieGeometryMath.hypot(x!, y!, z!)),
      );
      for (let axis: number = 0; axis < 3; ++axis) points[at + axis]! *= grow;
    },
  };
}

/** Length that a hair needs for each length that it climbs, about a slope of 24 degrees. */
const CLIMB: number = 2.5;
