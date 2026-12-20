import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IArmTrack } from "./IArmTrack";

export interface ICustodyPlan {
  readonly custody: readonly Reader.ICustody[];
  readonly contacts: readonly Reader.IContact[];
  readonly arms: readonly IArmTrack[];
  placed(id: string, instant: Reader.IInstant): Frame | null;
}
