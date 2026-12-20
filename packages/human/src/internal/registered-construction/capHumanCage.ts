import type { IHumanCage } from "./IHumanCage";
import type { IHumanCageSurface } from "./IHumanCageSurface";
import type { IHumanCageVertex } from "./IHumanCageVertex";
import { blendHumanCageVertex } from "./blendHumanCageVertex";
import { bridgeHumanCage } from "./bridgeHumanCage";

// Reduce each closed end to the eight edges of a two-by-two grid.
// The four cardinal samples meet the tip, keeping its valence four.
export function capHumanCage(
  cage: IHumanCage,
  rim: number[],
  tip: IHumanCageVertex,
  at?: IHumanCageSurface["at"],
): void {
  let ring: number[] = rim;
  while (ring.length > 8) {
    const count: number = Math.max(8, 2 * Math.ceil(ring.length / 4));
    const fraction: number = count / ring.length;
    const inner: number[] = Array.from({ length: count }, (_, i): number => {
      const point: IHumanCageVertex = cage.vertices[ring[Math.round(i * ring.length / count)]!]!;
      if (at) {
        // On a rounded pole the radius varies as the square root of
        // axial distance. Keep arc pitch while reducing the phase count.
        const station: number = tip.station + (point.station - tip.station) * fraction ** 2;
        return cage.vertices.push(at(station, 2 * Math.PI * i / count)) - 1;
      }
      const item: IHumanCageVertex = blendHumanCageVertex(point, tip, 1 - fraction);
      return cage.vertices.push({ ...item, phase: point.phase }) - 1;
    });
    bridgeHumanCage(cage, ring, inner, true);
    ring = inner;
  }
  if (ring.length !== 8) throw new RangeError("A terminal cap needs eight edges");
  const centre: number = cage.vertices.push(tip) - 1;
  for (let i = 0; i < 8; i += 2)
    cage.faces.push([ring[i]!, ring[i + 1]!, ring[(i + 2) % 8]!, centre]);
}
