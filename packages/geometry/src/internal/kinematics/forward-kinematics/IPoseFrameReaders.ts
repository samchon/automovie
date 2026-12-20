import type {
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../../operations/AutoMovieGeometryKinematicsOperations";
type IPoseFrames = SharedKinematics.IPoseFrames;

/** The list and map projections of an already composed demand. */
export interface IPoseFrameReaders {
  list: (frames: IPoseFrames) => IAutoMovieResolvedBone[];
  map: (frames: IPoseFrames) => IAutoMovieResolvedBones;
}
