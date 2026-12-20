import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

export const IDENTITY_FRAME: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieGeometryQuaternion.identity(),
};
