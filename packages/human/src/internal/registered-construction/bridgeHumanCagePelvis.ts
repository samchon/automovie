import type { IHumanCage } from "./IHumanCage";
import { alignHumanCageRim } from "./alignHumanCageRim";
import { blendHumanCageVertex } from "./blendHumanCageVertex";
import { bridgeHumanCage } from "./bridgeHumanCage";

/**
 * The lower pole of the closed trunk loft lies inside the two thighs.
 * Connect the measured seat to the actual outer thigh arcs instead of
 * following that narrowing cap. Match phases once at the complete seat
 * ring. The transition inserts a half-row between the two loops, so
 * reserve two intervals for that band. Both rims are girth extrema.
 */
export function bridgeHumanCagePelvis(
  cage: IHumanCage,
  rings: number[][],
  pelvis: number[],
): void {
  const seat = rings.at(-1)!;
  const rim = alignHumanCageRim(cage, seat, pelvis);
  cage.spans ??= new Map();
  const spans = cage.spans;
  for (const [i, id] of seat.entries()) {
    const index = i * rim.length / seat.length;
    const j = Math.floor(index);
    const a = blendHumanCageVertex(
      cage.vertices[rim[j]!]!,
      cage.vertices[rim[(j + 1) % rim.length]!]!,
      index - j,
    );
    const b = cage.vertices[id]!;
    for (let k = 0; k + 1 < rings.length; ++k) {
      const vertex = rings[k]![i]!;
      const v = cage.vertices[vertex]!;
      const s = (k + 2) / (rings.length + 1);
      const t = s * s * (3 - 2 * s);
      if (!(b.point[1] > a.point[1])) throw new RangeError("Unordered thigh and seat controls.");
      const station = a.point[1] + s * (b.point[1] - a.point[1]);
      v.point[1] = station;
      cage.vertices[vertex] = { ...v, station };
      v.point[0] = a.point[0] + t * (b.point[0] - a.point[0]);
      v.point[2] = a.point[2] + t * (b.point[2] - a.point[2]);
      const f = index - j;
      spans.set(vertex, [
        [rim[j]!, (1 - t) * (1 - f)], [rim[(j + 1) % rim.length]!, (1 - t) * f], [id, t],
      ]);
    }
  }
  bridgeHumanCage(cage, rings[0]!, rim, true, spans);
}
