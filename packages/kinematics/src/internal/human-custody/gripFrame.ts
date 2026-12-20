import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { rigSite, type Rigs } from "../performance/retainedRigs";

export function gripFrame(
  rigs: Rigs,
  owner: Reader.ISubject,
  side: AutoMovieHumanSide,
): Frame | null {
  const rig = rigs.get(owner.id);
  const site: string = side === "left" ? "gripLeft" : "gripRight";
  const local: Frame | undefined = rig && owner.bones
    ? rigSite(rig, owner.bones, site) : undefined;
  return local ? Rigid.prepareCompose(owner.root)(local) : null;
}
