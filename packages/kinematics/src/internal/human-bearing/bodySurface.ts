import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import { rigSite } from "../performance/retainedRigs";
import type { IPosedBody } from "./IPosedBody";

/** The world frame of a region of a posed body, null where the body has no such region. */
export function bodySurface({ rig, root, bones }: IPosedBody, region: string): Frame | null {
  const local: Frame | undefined = rigSite(rig, bones, region);
  return local ? Rigid.prepareCompose(root)(local) : null;
}
