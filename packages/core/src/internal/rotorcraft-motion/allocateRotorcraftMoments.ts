import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreVector3 as V } from "../../math/algebra/AutoMovieCoreVector3";
import type { AutoMovieCoreMotionRotorcraft as Rotorcraft } from "../../motion/evaluation/AutoMovieCoreMotionRotorcraft";
import type { IRotorcraftAllocationRow } from "./IRotorcraftAllocationRow";

/** Invert Drake's force and moment allocation for two centred arms. */
export function allocateRotorcraftMoments(
  rotors: readonly Rotorcraft.IRotor[],
): IRotorcraftAllocationRow[] {
  const cw: Rotorcraft.IRotor = rotors.find(
    (rotor: Rotorcraft.IRotor): boolean => rotor.spin === "clockwise",
  )!;
  const ccw: Rotorcraft.IRotor = rotors.find(
    (rotor: Rotorcraft.IRotor): boolean => rotor.spin === "counterclockwise",
  )!;
  const a: IAutoMovieVector3 = cw.position;
  const b: IAutoMovieVector3 = ccw.position;
  const across: number = 1 / (2 * cw.thrust * (a.x * b.z - a.z * b.x));
  const yaw: number = 1 / (4 * cw.moment);
  return rotors.map((rotor: Rotorcraft.IRotor): IRotorcraftAllocationRow => {
    const clockwise: boolean = rotor.spin === "clockwise";
    const along: number = (rotor === cw || rotor === ccw ? 1 : -1) * across;
    const row: IAutoMovieVector3 = clockwise
      ? V.create(along * b.x, yaw, along * b.z)
      : V.create(-along * a.x, -yaw, -along * a.z);
    return { row, scale: V.length(row) };
  });
}
