import type { IAutoMovieResolvedPose, IAutoMovieResolvedStaging, IAutoMovieRigidTransform, IAutoMovieStagingResult } from "@automovie/interface";

import type { IMoving } from "../frame-moving/IMoving";
import { carryMotion } from "../frame-moving/carryMotion";
import { invertMotion } from "../frame-moving/invertMotion";
import { relativeTo } from "../frame-moving/relativeTo";
import { linkFrame } from "../least-work/linkFrame";
import type { IPasses } from "../leg-solving/IPasses";
import type { IHung } from "./IHung";

/**
 * Tell where the root of a body is on the link that bears it and how it moves there, or `null` where one of both has
 * no place in the pose.
 *
 * What only rides on the link stands still in these axes, however fast the link goes. Without the speed of one of both
 * the body has none here either.
 */
export function hangOnBearer(
  { bodies }: Pick<IAutoMovieResolvedStaging, "bodies">,
  sweepTree: IPasses["sweepTree"],
  pose: IAutoMovieResolvedPose,
  body: number,
  on: IHung["on"],
): IAutoMovieStagingResult<IAutoMovieResolvedPose.IBody | null> {
  const own: IAutoMovieResolvedPose.IBody | undefined = pose.bodies.find((one) => one.body === body);
  const bearer: IAutoMovieResolvedPose.IBody | undefined = pose.bodies.find((one) => one.body === on.body);
  if (own === undefined || bearer === undefined) return { success: true, value: null };
  const isMoving: boolean = own.velocity !== null && bearer.velocity !== null && bearer.rates !== null;
  const swept = sweepTree({ rig: bodies[on.body]!.rig, pose: bearer, want: { links: Int32Array.of(on.link), velocities: isMoving } });
  if (!swept.success) return swept;
  const { frames, velocities } = swept.value;
  const at: IAutoMovieRigidTransform = linkFrame(frames, on.link);
  if (velocities === null || own.velocity === null)
    return { success: true, value: { ...own, root: relativeTo(at, own.root), velocity: null } };
  const speed = (slot: number) => ({
    x: velocities[6 * on.link + slot]!, y: velocities[6 * on.link + slot + 1]!, z: velocities[6 * on.link + slot + 2]!,
  });
  const { at: root, velocity }: IMoving = carryMotion(
    invertMotion({ at, velocity: { linear: speed(0), angular: speed(3) } }),
    { at: own.root, velocity: own.velocity },
  );
  return { success: true, value: { ...own, root, velocity } };
}
