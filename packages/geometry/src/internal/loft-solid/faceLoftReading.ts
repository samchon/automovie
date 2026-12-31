import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolid } from "./ILoftSolid";
import type { prepareLoftNormals } from "./prepareLoftNormals";
import { slopeLoftReading } from "./slopeLoftReading";
import { turnLoftFrame } from "./turnLoftFrame";

/**
 * Direction in which the distance to several joined skins grows, from the normals of their cubic lofts.
 *
 * A reading mixes the normals at the three samples round its place. Here each part that weighs
 * gives the normal of its own loft at that place instead. The mixed one stays where the
 * loft has no steady normal.
 */
export function faceLoftReading(
  reading: ILoftComposition.IReading,
  normals: ReadonlyMap<ILoftSolid, ReturnType<typeof prepareLoftNormals>>,
): [number, number, number] {
  return slopeLoftReading({
    ...reading,
    parts: reading.parts.map((entry) => {
      if (entry.weight === 0) return entry;
      const exact: [number, number, number] | null | undefined = normals.get(entry.part.solid)?.(entry.reading);
      return exact
        ? { ...entry, reading: { ...entry.reading, normal: turnLoftFrame(entry.part.frame, ...exact) } }
        : entry;
    }),
  });
}
