import type { IShortestPathEntry } from "./IShortestPathEntry";

/** A graph with nonnegative edge lengths and the nodes its paths start from. */
export interface IShortestPathSearchProps {
  /** Number of nodes. */
  count: number;

  /** Starting nodes with the length already behind them; a node may repeat. */
  sources: readonly IShortestPathEntry[];

  /** Offer every edge leaving `node` by its other end and length. */
  edges: (
    node: number,
    offer: (other: number, length: number) => void,
  ) => void;

  /** A path as long as this is not followed; unbounded by default. */
  limit?: number;

  /** Storage of `count` distances to overwrite and return; new by default. */
  distances?: Float64Array<ArrayBuffer>;

  /** Observe each shorter path to `node` found through `from`. */
  reached?: (node: number, from: number) => void;

  /** Observe each node once its distance is final, nearest first. */
  settled?: (node: number) => void;
}
