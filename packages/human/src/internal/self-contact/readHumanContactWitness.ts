import type { IHumanContactInspection } from "./IHumanContactInspection";
import type { IHumanContactTrace } from "./IHumanContactTrace";
import type { IHumanContactWitness } from "./IHumanContactWitness";
import type { IHumanSelfContactPair } from "./IHumanSelfContactPair";

/** Report one measured pair without serializing positions or construction objects. */
export function readHumanContactWitness(
  inspection: IHumanContactInspection,
  pair: IHumanSelfContactPair | null,
): { paths: string[]; description: string } {
  const witness: IHumanContactWitness | undefined = pair?.witness;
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
    const source: string = face.producer.kind === "bound"
      ? face.producer.rows[0]!.declaration!.type
      : face.producer.kind;
    const { openEdges, invalidEdges, folds, collapsed } = face.topology;
    return `${face.part} triangle ${face.triangle} (${[...owners].join(", ") || "no chart"}, producer ${source}, ${openEdges} open, ${invalidEdges} invalid, ${folds} folded${collapsed ? ", collapsed" : ""})`;
  }
  return {
    paths,
    description: `. ${witness.kind} between ${describe(a)} and ${describe(b)}`,
  };
}
