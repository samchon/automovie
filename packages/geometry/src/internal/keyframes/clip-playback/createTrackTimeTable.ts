interface ITrackTimeLeaf {
  readonly kind: "leaf";
  readonly index: number;
  readonly times: readonly number[];
}

interface ITrackTimeBranch {
  readonly kind: "branch";
  readonly at: number;
  readonly children: Map<number, TrackTimeNode>;
  negZero?: TrackTimeNode;
}

type TrackTimeNode = ITrackTimeLeaf | ITrackTimeBranch;

/**
 * Deduplicate key-time arrays by exact element equality (preserving signed
 * zeros via `Object.is`) in `O(length)` work using a length-bucketed
 * first-difference trie instead of linear scans over all prior clocks.
 */
export function createTrackTimeTable(): {
  readonly intern: (
    times: readonly number[],
    onNew: () => number,
  ) => number;
} {
  const byLength: Map<number, TrackTimeNode> = new Map();

  return {
    intern(times: readonly number[], onNew: () => number): number {
      const length: number = times.length;
      let node: TrackTimeNode | undefined = byLength.get(length);
      if (node === undefined) {
        const index: number = onNew();
        byLength.set(length, { kind: "leaf", index, times });
        return index;
      }

      let parent: ITrackTimeBranch | undefined;
      let parentKey: number = 0;
      let parentNegZero: boolean = false;
      while (node.kind === "branch") {
        const key: number = times[node.at]!;
        const isNegZero: boolean = Object.is(key, -0);
        const next: TrackTimeNode | undefined = isNegZero
          ? node.negZero
          : node.children.get(key);
        if (next === undefined) {
          const index: number = onNew();
          const leaf: ITrackTimeLeaf = { kind: "leaf", index, times };
          if (isNegZero) node.negZero = leaf;
          else node.children.set(key, leaf);
          return index;
        }
        parent = node;
        parentKey = key;
        parentNegZero = isNegZero;
        node = next;
      }

      const existing: readonly number[] = node.times;
      for (let i: number = 0; i < length; ++i) {
        const a: number = existing[i]!;
        const b: number = times[i]!;
        if (Object.is(a, b)) continue;
        const index: number = onNew();
        const fresh: ITrackTimeLeaf = { kind: "leaf", index, times };
        const branch: ITrackTimeBranch = {
          kind: "branch",
          at: i,
          children: new Map(),
        };
        if (Object.is(a, -0)) branch.negZero = node;
        else branch.children.set(a, node);
        if (Object.is(b, -0)) branch.negZero = fresh;
        else branch.children.set(b, fresh);
        if (parent === undefined) byLength.set(length, branch);
        else if (parentNegZero) parent.negZero = branch;
        else parent.children.set(parentKey, branch);
        return index;
      }
      return node.index;
    },
  };
}
