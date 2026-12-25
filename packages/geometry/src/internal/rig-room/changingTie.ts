import type { RigCoupling } from "./RigCoupling";
import type { RigTie } from "./RigTie";

/**
 * Give a coupling that does not always bind both ways and from the stated place, else `null`.
 *
 * A latch is the short form of a tie that holds what it finds wherever the other coordinate lies
 * outside of its range, and is given as that.
 */
export function changingTie(coupling: RigCoupling): RigTie | null {
  if (coupling.type === "loop") return null;
  if (coupling.type === "latch") {
    const { locked, by, least, most } = coupling;
    return {
      type: "sum",
      coordinates: Int32Array.of(locked),
      factors: Float64Array.of(1),
      least: 0,
      most: 0,
      engaged: true,
      while: [{ coordinate: by, least, most, outside: true }],
    };
  }
  return coupling.while || coupling.engaged || coupling.oneWay
    ? coupling
    : null;
}
