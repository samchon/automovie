import type { IMeetingRecord } from "./IMeetingRecord";

/** A trie node: its children by the next key part and the records keyed here. */
export interface INode {
  next: Map<string | number | undefined, INode>;
  records: IMeetingRecord[];
}
