import type { IRecord } from "./IRecord";

/** A private computation whose caller selects one already tracked result. */
export const TRACE_PROJECTION: unique symbol = Symbol("compiler.traceProjection");

/**
 * A projection can bypass a wrapper on a warm read. Both paths have the same
 * dependency only if that wrapper read just the source with the same input
 * and installation. Keep every extra read or overlay in the trace.
 */
export function traceProjection(wrapper: IRecord, reader?: IRecord): IRecord {
  const projection = wrapper.query.identity?.[TRACE_PROJECTION];
  if (!projection || (reader && projection.reader !== reader.query.name) ||
      !wrapper.edges.length || wrapper.edges.length > 2 ||
      wrapper.lent.length || wrapper.loanTrace !== undefined)
    return wrapper;
  const edge = wrapper.edges[0]!;
  if (edge.type !== "record" || edge.inner.length || edge.borrowed ||
      edge.record.query.name !== projection.source ||
      edge.record.installation !== wrapper.installation ||
      edge.version !== wrapper.version || edge.version !== edge.record.version ||
      edge.serial !== edge.record.serial)
    return wrapper;
  // A synchronous handoff skips a lookup. On reuse, the caller may instead
  // ask again for exactly the record the source already consumed.
  const repeat = wrapper.edges[1];
  if (repeat && (repeat.type !== "record" || repeat.inner.length || repeat.borrowed ||
      repeat.version !== repeat.record.version || repeat.serial !== repeat.record.serial ||
      !edge.record.edges.some((read) => read.type === "record" &&
        !read.inner.length && !read.borrowed && read.record === repeat.record &&
        read.version === repeat.version && read.serial === repeat.serial)))
    return wrapper;
  return edge.record;
}
