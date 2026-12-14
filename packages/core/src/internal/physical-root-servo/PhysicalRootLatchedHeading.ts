import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IPhysicalRootLatchedSeatingEntry } from "./IPhysicalRootLatchedSeatingEntry";

/** A body's latched heading. */
export type PhysicalRootLatchedHeading = (
  seating: Readonly<Record<string, IPhysicalRootLatchedSeatingEntry>> | undefined,
  planted: Readonly<Record<string, IAutoMovieRigidTransform>> | undefined,
  swinging: readonly string[],
) => IAutoMovieQuaternion;
