import type {
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAssemblyContactRelation } from "./IAssemblyContactRelation";

/** One numerical result with detached model-space witnesses. */
export interface IAssemblyContactMeasurement {
  readonly relation: IAssemblyContactRelation;
  readonly status: "measured";
  readonly verdict: "join" | "clear" | "overlap" | "missing" | "shortfall" | "ambiguous";
  /** Coordinate resolution indicator in metres, never a passing tolerance. */
  readonly resolution: number;
  /** AABB candidate at this relation's clearance, independent of the verdict. */
  readonly candidate: boolean;
  /** Signed distance in metres and witness points in the assembly frame. */
  readonly contact: IAutoMoviePhysicalShapePairContact;
  /** Support points in opposite directions along the witness normal. */
  readonly features: readonly [IAutoMovieVector3[], IAutoMovieVector3[]];
  /** Source families whose collider may differ from the declared solid. */
  readonly proxies: readonly string[];
}
