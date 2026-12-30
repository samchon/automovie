import type { IEdge } from "./IEdge";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import { chargeEdges } from "./chargeEdges";
import { hasInlineAdmissions } from "./hasInlineAdmissions";

/** Replace what a record read, and count the readers of what it names now and named before. */
export function linkEdges(
  request: Pick<IRequest, "store" | "loose">,
  record: IRecord,
  edges: readonly IEdge[],
): void {
  const before: readonly IEdge[] = record.edges;
  let inline = false;
  for (const edge of edges) {
    if (edge.type === "record") ++edge.record.readers;
    inline ||= hasInlineAdmissions(edge);
  }
  record.inlineAdmissions = inline;
  record.edges = edges;
  ++record.trace;
  chargeEdges(request.store, record);
  for (const edge of before)
    if (edge.type === "record" && --edge.record.readers === 0)
      request.loose.add(edge.record);
}
