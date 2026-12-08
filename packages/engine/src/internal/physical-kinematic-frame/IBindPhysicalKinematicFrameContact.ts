import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";

import type {
  preparePhysicalGeometryContact,
} from "../physical-geometry/preparePhysicalGeometryContact";

export interface IBindPhysicalKinematicFrameContact {
  source: Omit<IAutoMoviePreparePhysicalGeometry.ICollider, "pose">;
  target: Omit<IAutoMoviePreparePhysicalGeometry.ICollider, "pose">;
  contact: ReturnType<typeof preparePhysicalGeometryContact>;
}
