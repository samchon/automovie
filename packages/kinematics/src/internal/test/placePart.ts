import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieResolvedPose, IAutoMovieResolvedStaging, IAutoMovieRigidTransform } from "@automovie/interface";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { acceptStaged } from "./acceptStaged";

/**
 * The place in the world of a link or a site of a body at a pose.
 *
 * @param name The link or the site. Absent, the root.
 */
export function placePart({ bodies }: IAutoMovieResolvedStaging, pose: IAutoMovieResolvedPose, id: string, name?: string): IAutoMovieRigidTransform {
  const body: number = bodies.findIndex((one) => one.id === id);
  const { rig } = bodies[body]!;
  const site = rig.rig.sites?.find((one) => one.id === name);
  const link: number = site ? rig.sites.find((one) => one.id === name)!.link : name === undefined ? 0 : rig.links.findIndex((one) => one.id === name);
  const { frames } = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig, pose: pose.bodies.find((one) => one.body === body)!, want: {} }));
  const [x, y, z, qx, qy, qz, qw] = Array.from(frames.subarray(7 * link, 7 * link + 7));
  const at: IAutoMovieRigidTransform = { position: { x: x!, y: y!, z: z! }, rotation: { x: qx!, y: qy!, z: qz!, w: qw! } };
  return site?.on.type === "link" ? AutoMovieGeometryRigidTransform.prepareCompose(at)(site.on.frame) : at;
}
