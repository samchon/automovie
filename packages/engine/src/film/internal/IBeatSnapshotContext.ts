import type { IAutoMovieSampledChannel } from "@automovie/interface";
import {
  IAutoMovieBeatEndFootPlant,
  IAutoMovieMountBinding,
} from "@automovie/interface";
import type { IPerformanceEntry } from "./IPerformanceEntry";
import type { IAuthoredMotion } from "./IAuthoredMotion";

/** The channels, bindings and motions a beat snapshot reads at one instant. */
export interface IBeatSnapshotContext {
  /*
   * Shot-local seconds the snapshot is taken at.
   */
  instant: number;

  /*
   * The channel keys of the object-motion clips, in sampled order.
   */
  keys: readonly string[];

  /*
   * The object channels sampled at the snapshot instant, by place among `keys`.
   */
  channels: readonly (IAutoMovieSampledChannel | undefined)[];

  /*
   * The object channels sampled at any shot instant, by place among `keys`.
   */
  channelsAt: (
    time: number,
  ) => readonly (IAutoMovieSampledChannel | undefined)[];

  /*
   * Nodes some object-motion track translates; only these can be baked.
   */
  bakedNodes: ReadonlySet<string>;

  /*
   * Accepted motion identities with their original input positions.
   */
  motionById: ReadonlyMap<string, IAuthoredMotion>;

  /*
   * Unique node performances with pose clocks and duplicate-report positions.
   */
  performanceByNode: ReadonlyMap<string, IPerformanceEntry>;

  /*
   * Borrowed persistent binding per uniquely admitted mount node.
   */
  mountByNode: ReadonlyMap<string, IAutoMovieMountBinding>;

  /*
   * Borrowed world-space plant runs per uniquely admitted plant entry.
   */
  plantsByNode: ReadonlyMap<string, readonly IAutoMovieBeatEndFootPlant[]>;
}
