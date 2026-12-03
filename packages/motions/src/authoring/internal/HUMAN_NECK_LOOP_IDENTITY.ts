import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

export const HUMAN_NECK_LOOP_IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieEngineQuaternion.identity(),
};
