import type {
  IAutoMovieHumanBodyTree,
  IAutoMovieViewPart,
} from "@automovie/interface";

/** Retain only each builder's last actual original, including failed replacements. */
export function humanBodyTreeContext(
  head: ReadonlyMap<string, IAutoMovieViewPart> | undefined,
  records: IAutoMovieHumanBodyTree.ContextRecords,
): ReadonlyMap<string, IAutoMovieViewPart> {
  const parts: Map<string, IAutoMovieViewPart> = new Map(head);
  for (const record of records)
    if (record.result.part === null) parts.delete(record.name);
    else parts.set(record.name, record.result.part);
  return parts;
}
