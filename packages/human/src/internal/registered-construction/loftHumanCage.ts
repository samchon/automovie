import type { IHumanCage } from "./IHumanCage";
import type { IHumanCagePort } from "./IHumanCagePort";
import type { IHumanCageVertex } from "./IHumanCageVertex";

// The port and its host share vertex identities. Omit interior controls
// entirely, including on a port straddling the phase origin.
export function loftHumanCage(
  cage: IHumanCage,
  stations: readonly number[],
  count: number,
  at: (station: number, phase: number) => IHumanCageVertex,
  ports: readonly IHumanCagePort[] = [],
): number[][] {
  const wrap = (i: number): number => ((i % count) + count) % count;
  const rings: number[][] = [];
  for (let r = 0; r < stations.length; ++r) {
    const ring: number[] = [];
    for (let c = 0; c < count; ++c) {
      const omitted: boolean = ports.some((p) =>
        r > p.row && r < p.row + p.height && wrap(c - p.column) > 0 && wrap(c - p.column) < p.width);
      ring.push(omitted ? -1 : cage.vertices.push(at(stations[r]!, 2 * Math.PI * c / count)) - 1);
    }
    rings.push(ring);
    if (!r) continue;
    const prev: number[] = rings[r - 1]!;
    for (let c = 0; c < count; ++c) {
      if (ports.some((p) => r > p.row && r <= p.row + p.height && wrap(c - p.column) < p.width)) continue;
      const next: number = wrap(c + 1);
      cage.faces.push([prev[c]!, ring[c]!, ring[next]!, prev[next]!]);
    }
  }
  for (const { name, row, column, height, width } of ports) {
    if (row <= 0 || row + height >= stations.length - 1 || width >= count || width < 1 || height < 1)
      throw new RangeError(`Unbounded port ${name}`);
    const loop: number[] = [];
    for (let x = 0; x < width; ++x) loop.push(rings[row]![wrap(column + x)]!);
    for (let y = 0; y < height; ++y) loop.push(rings[row + y]![wrap(column + width)]!);
    for (let x = width; x > 0; --x) loop.push(rings[row + height]![wrap(column + x)]!);
    for (let y = height; y > 0; --y) loop.push(rings[row + y]![wrap(column)]!);
    if (loop.includes(-1) || cage.loops.has(name)) throw new RangeError(`Overlapping port ${name}`);
    cage.loops.set(name, loop);
  }
  return rings;
}
