import type { IAutoMoviePoses } from "@automovie/interface";

import type { ResolvePhysicalContactPose } from "./ResolvePhysicalContactPose";

export type PhysicalContactTargetRowsScope = {
  key(bone: string): string;
  local(poses: IAutoMoviePoses): IAutoMoviePoses;
  resolve: ResolvePhysicalContactPose;
};
