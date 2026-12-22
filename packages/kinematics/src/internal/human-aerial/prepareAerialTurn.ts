import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanFlight as Flight,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import { AutoMoviePhysicsMomentumOperations as Momentum } from "@automovie/physics";

import type { aerialMassHistory } from "./aerialMassHistory";
import { readAerialTurn } from "./readAerialTurn";

/**
 * Turn a body in the air about its mass centre by its angular momentum alone.
 *
 * @param history The body's mass in its declared shape by film second.
 * @param turns The somersaults and twists made, or the world attitude reached.
 * @param entry The world attitude at release.
 * @param boundaries The release, the touchdown and the posture keys between them.
 * @param shift Metres from the course's end to the root as the body touches down.
 * @returns Null when no angular momentum was found that gives the turn.
 */
export function prepareAerialTurn(
  history: NonNullable<ReturnType<typeof aerialMassHistory>>,
  turns: (Omit<Flight.ITurns, "somersaults"> & { somersaults: number }) | { arrival: Rotation },
  entry: Rotation,
  boundaries: readonly number[],
  shift?: Vector,
): ReturnType<typeof readAerialTurn> | null {
  const turn: Momentum.IFreeFlightTurnProps["turn"] = "arrival" in turns
    ? { type: "attitude", rotation: Q.multiply(Q.inverse(entry), turns.arrival) }
    : { type: "count", axis: turns.axis ?? "transverse", somersaults: turns.somersaults, twists: turns.twists ?? 0 };
  const records = Momentum.prepareFreeFlightTurn({ knots: boundaries, shape: history, turn });
  return records && readAerialTurn(records, entry, shift);
}
