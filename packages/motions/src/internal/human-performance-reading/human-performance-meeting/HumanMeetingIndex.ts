import type { IAutoMovieMotionMeeting } from "@automovie/interface";

import type { IMeetingRecord } from "./human-meeting-index/IMeetingRecord";
import type { INode } from "./human-meeting-index/INode";

/**
 * The performance's meeting records, owned in planning order and indexed by
 * act, cast and window, so a role reads the latest record of its meeting in
 * one lookup.
 *
 * Each record is keyed once, when pushed, along a trie of the act, each cast
 * subject in order and the window's ends. Records only grow by `push` and
 * shrink from the end by `truncate`, so every trie node lists its records in
 * planning order and a truncated record is always its node's last.
 */
export class HumanMeetingIndex {
  /**
   * The records in planning order. The performance state publishes this list;
   * only `push` and `truncate` change it.
   */
  public readonly records: IMeetingRecord[] = [];

  /** The trie node each record is keyed at, by its place in `records`. */
  private readonly nodes: INode[] = [];

  /** Anchored meetings by action id, in the same order as the records. */
  private readonly anchored: Map<string, IMeetingRecord[]> = new Map();

  /** The trie's root, keyed by act. */
  private readonly root: INode = { next: new Map(), records: [] };

  /**
   * Record a computed meeting.
   * Parameter record: The meeting with its act, cast and window.
   */
  public push(record: IMeetingRecord): void {
    const node: INode = this.node(
      record.act,
      record.cast,
      record.window,
      true,
    )!;
    node.records.push(record);
    this.nodes.push(node);
    const anchor: string | undefined = record.anchor;
    if (anchor !== undefined) {
      const kept: IMeetingRecord[] | undefined = this.anchored.get(anchor);
      if (kept === undefined) this.anchored.set(anchor, [record]);
      else kept.push(record);
    }
    this.records.push(record);
  }

  /**
   * Drop the records a rolled-back placement computed.
   * Parameter length: The record count to keep.
   */
  public truncate(length: number): void {
    while (this.records.length > length) {
      const anchor: string | undefined = this.records.pop()!.anchor;
      this.nodes.pop()!.records.pop();
      if (anchor !== undefined) {
        const kept: IMeetingRecord[] = this.anchored.get(anchor)!;
        kept.pop();
        if (kept.length === 0) this.anchored.delete(anchor);
      }
    }
  }

  /** The partner's planned departure for an anchored meeting, in film seconds. */
  public departure(anchor: string, subject: string): number | undefined {
    const record: IMeetingRecord | undefined = this.anchored.get(anchor)?.at(
      -1,
    );
    if (record === undefined || record.subject === subject) return undefined;
    const start: number | undefined = record.meeting.starts?.[subject];
    return typeof start === "number" ? start : undefined;
  }

  /**
   * The latest meeting recorded for an act, cast and window.
   * Parameter act: The meeting's kind.
   * Parameter cast: Every performer's subject id, in code-unit order.
   * Parameter window: The film seconds it holds over, if stated.
   * Returns: The record, or none.
   */
  public last(
    act: string,
    cast: readonly string[],
    window: IAutoMovieMotionMeeting.IWindow | undefined,
  ): IMeetingRecord | undefined {
    return this.node(act, cast, window, false)?.records.at(-1);
  }

  /** The trie node of a key, made on the way when `make` is set. */
  private node(
    act: string,
    cast: readonly string[],
    window: IAutoMovieMotionMeeting.IWindow | undefined,
    make: boolean,
  ): INode | undefined {
    let node: INode = this.root;
    for (const key of [act, cast.length, ...cast, window?.start, window?.end]) {
      let child: INode | undefined = node.next.get(key);
      if (child === undefined) {
        if (!make) return undefined;
        child = { next: new Map(), records: [] };
        node.next.set(key, child);
      }
      node = child;
    }
    return node;
  }
}
