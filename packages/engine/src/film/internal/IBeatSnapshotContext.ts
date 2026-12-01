import type { IAutoMovieSampledChannel } from "@automovie/interface";
import {
  IAutoMovieBeatEndFootPlant,
  IAutoMovieMountBinding,
} from "@automovie/interface";
import type { IPerformanceEntry } from "./IPerformanceEntry";
import type { IResolveBeatSnapshotResolveContextMotionByIdEntry } from "./IResolveBeatSnapshotResolveContextMotionByIdEntry";

/** The channels, bindings and motions a beat snapshot reads at one instant. */
export interface IResolveBeatSnapshotResolveContext {
  /*
   * Shot-local seconds the snapshot is taken at.
   */
  instant: number;

  /*
   * Per-call lazy object-channel samples, shared at each exact shot instant.
   */
  channelsAt: (time: number) => ReadonlyMap<string, IAutoMovieSampledChannel>;

  /*
   * Nodes some object-motion track translates; only these can be baked.
   */
  bakedNodes: ReadonlySet<string>;

  /*
   * Accepted motion identities with their original input positions.
   */
  motionById: ReadonlyMap<string, IResolveBeatSnapshotResolveContextMotionByIdEntry>;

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
