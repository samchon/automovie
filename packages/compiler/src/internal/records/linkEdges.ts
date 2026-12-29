import type { IEdge } from "./IEdge";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import { chargeEdges } from "./chargeEdges";

/** Replace what a record read, and count the readers of what it names now and named before. */
export function linkEdges(
  request: Pick<IRequest, "store" | "loose">,
  record: IRecord,
  edges: readonly IEdge[],
): void {
  const before: readonly IEdge[] = record.edges;
  for (const edge of edges) if (edge.type === "record") ++edge.record.readers;
  record.edges = edges;
  ++record.trace;
  chargeEdges(request.store, record);
  for (const edge of before)
    if (edge.type === "record" && --edge.record.readers === 0)
      request.loose.add(edge.record);
}
