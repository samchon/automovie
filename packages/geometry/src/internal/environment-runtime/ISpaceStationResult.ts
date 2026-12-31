import type {
  IAutoMovieRigidTransform,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import type { EnvironmentFault } from "./EnvironmentFault";

/** Resolved station sites (`approach`, `use`, `leave`) and clear-area check for one declared station (#8809). */
export interface ISpaceStationResult {
  /** Station identifier declared on the space. */
  readonly id: string;
  /** Resolved station origin frame facing the station's focus (or anchor orientation when focus is absent). */
  readonly frame: IAutoMovieRigidTransform;
  /** Published site anchors following the `#7952` naming convention (`[id, "approach" | "use" | "leave"]`). */
  readonly sites: {
    readonly approach: IAutoMovieRigidTransform;
    readonly use: IAutoMovieRigidTransform;
    readonly leave: IAutoMovieRigidTransform;
  };
  /** World-space bounding box of the checked clear area, or `null` when none was declared. */
  readonly clearAreaBounds: IAutoMovieWorldBounds | null;
  /** Solid intrusions detected inside the clear area; nothing is moved. */
  readonly overlaps: readonly ISpaceStationResult.IOverlap[];
  /** Ordered faults emitted while resolving this station. */
  readonly faults: readonly EnvironmentFault[];
}

export namespace ISpaceStationResult {
  /** One solid overlap discovered inside a station's required clear area (#8809). */
  export interface IOverlap {
    /** Identifier of the solid that intrudes into the station's clear area. */
    readonly solidId: string;
    /** Maximum axis-aligned penetration depth in metres along the shortest separation axis. */
    readonly depth: number;
  }
}
