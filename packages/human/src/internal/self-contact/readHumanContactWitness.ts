import type { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";

import type { IHumanContactInspection } from "./IHumanContactInspection";
import type { IHumanContactTrace } from "./IHumanContactTrace";

/** Report one measured pair without serializing positions or construction objects. */
export function readHumanContactWitness(
  inspection: IHumanContactInspection,
  pair: AutoMovieGeometryMeshInspectionOperations.IRegionContactPair | null,
): { paths: string[]; description: string } {
  const witness: AutoMovieGeometryMeshInspectionOperations.IRegionContactWitness | undefined = pair?.witness;
  if (witness === undefined) return { paths: [], description: "" };
  const a: IHumanContactTrace = inspection.trace(witness.triangle);
  const b: IHumanContactTrace = inspection.trace(witness.other);
  const paths: string[] = a.part === b.part
    ? [a.part]
    : a.part < b.part
      ? [a.part, b.part]
      : [b.part, a.part];
  function describe(face: IHumanContactTrace): string {
    const owners: Set<string> = new Set();
    for (const corner of face.corners)
      if (corner.material !== null) owners.add(corner.material.owner);
    const { openEdges, invalidEdges, folds, collapsed } = face.topology;
    return `${face.part} triangle ${face.triangle} (${[...owners].join(", ") || "no chart"}, ${openEdges} open, ${invalidEdges} invalid, ${folds} folded${collapsed ? ", collapsed" : ""})`;
  }
  return {
    paths,
    description: `. ${witness.kind} between ${describe(a)} and ${describe(b)}`,
  };
}
