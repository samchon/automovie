import { HUMAN_MOUTH_CLOSED } from "../../head/mouth/HUMAN_MOUTH_CLOSED";
import type { IHumanSurface } from "../IHumanSurface";
import { sealHumanLips } from "./sealHumanLips";

/** Reserve clearance where opposing triangles span different stations along the rim. */
export function sealHumanMeshLips(
  mouth: Parameters<typeof sealHumanLips>[0],
  positions: Float64Array,
  paired?: Pick<IHumanSurface, "owners" | "parts" | "boundaries" | "net">,
): void {
  // The shared rings already meet point for point. Flattening their outer
  // rolls against the analytic contact can turn the chords inside out.
  // Only the cutter's inner walls still carry its construction clearance.
  if (paired) {
    const slit = paired.parts.indexOf("lipSlit");
    // Use one ordered pair throughout. Only an isolated drawing can
    // supply the two source paths without a material net.
    const [upper, lower] = paired.net
      ? paired.net.rims.lip ?? []
      : [paired.boundaries?.["lip.upper"], paired.boundaries?.["lip.lower"]];
    if (slit < 0 || !upper || !lower || upper.length < 3 || upper.length !== lower.length)
      throw new RangeError("Paired lips require the slit and two complete contact paths.");
    const owners = paired.owners;
    // A coincident contact is two physical rows, except for the
    // commissures. A cutter-owned contact would move during sealing.
    for (let i = 0; i < upper.length; ++i) {
      const a = upper[i]!;
      const b = lower[i]!;
      const corner = i === 0 || i === upper.length - 1;
      if ((a === b) !== corner || owners[a] === slit || owners[b] === slit ||
        a < 0 || b < 0 || a >= owners.length || b >= owners.length ||
        positions[3 * a] !== positions[3 * b] ||
        positions[3 * a + 1] !== positions[3 * b + 1] ||
        positions[3 * a + 2] !== positions[3 * b + 2])
        throw new RangeError(`Unpaired lip contact at station ${i}.`);
    }
    for (let first = owners.indexOf(slit); first >= 0;) {
      let end = first + 1;
      while (owners[end] === slit) ++end;
      sealHumanLips(mouth, positions.subarray(3 * first, 3 * end), HUMAN_MOUTH_CLOSED);
      first = owners.indexOf(slit, end);
    }
    return;
  }
  // An isolated sagittal section has one contact height. No chord
  // interpolates between stations, so its two walls can close directly.
  for (let i = 5; i < positions.length; i += 3)
    if (positions[i] !== positions[2])
      return sealHumanLips(mouth, positions, HUMAN_MOUTH_CLOSED);
  sealHumanLips(mouth, positions);
}
