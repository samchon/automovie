import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreMotionRotorcraft } from "../../motion/evaluation/AutoMovieCoreMotionRotorcraft";

/** Checks centred, opposite-spin arm pairs for the hover equilibrium. */
export function isBalancedQuad(
  rotors: readonly AutoMovieCoreMotionRotorcraft.IRotor[],
): boolean {
  if (rotors.length !== 4) return false;
  const reference: AutoMovieCoreMotionRotorcraft.IRotor = rotors[0]!;
  if (reference.thrust <= 0 || reference.moment <= 0) return false;
  const clockwise: IAutoMovieVector3[] = [];
  const counterclockwise: IAutoMovieVector3[] = [];
  for (const rotor of rotors) {
    if (
      rotor.thrust !== reference.thrust ||
      rotor.moment !== reference.moment
    )
      return false;
    (rotor.spin === "clockwise" ? clockwise : counterclockwise).push(
      rotor.position,
    );
  }
  const [a, b]: IAutoMovieVector3[] = clockwise;
  const [c, d]: IAutoMovieVector3[] = counterclockwise;
  return (
    a !== undefined &&
    b !== undefined &&
    c !== undefined &&
    d !== undefined &&
    a.x === -b.x &&
    a.z === -b.z &&
    c.x === -d.x &&
    c.z === -d.z &&
    a.x * c.z !== a.z * c.x
  );
}
