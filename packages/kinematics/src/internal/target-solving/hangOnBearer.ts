import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { stagingFinding } from "../finding-placing/stagingFinding";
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
  const own: IAutoMovieResolvedPose.IBody | undefined = pose.bodies.find(
    (one) => one.body === body,
  );
  const bearer: IAutoMovieResolvedPose.IBody | undefined = pose.bodies.find(
    (one) => one.body === on.body,
  );
  if (own === undefined || bearer === undefined)
    return { success: true, value: null };
  const { rig, id } = bodies[on.body]!;
  // A sweep reads the coordinates of a resolved pose without checking their count.
  if (bearer.values.length !== rig.coordinates.length)
    return {
      success: false,
      value: null,
      errors: [stagingFinding({
        kind: bearer.values.length < rig.coordinates.length ? "missing" : "conflict",
        segments: ["bodies", on.body],
        value: bearer.values.length,
        expected: `${rig.coordinates.length} values, one for each coordinate of ${id}`,
        reason: `The pose of ${id} has the wrong number of values to place its bearing link.`,
        fix: "Supply a pose with one value for each coordinate of the bearer.",
      })],
    };
  const isMoving: boolean = own.velocity !== null &&
    bearer.velocity !== null &&
    bearer.rates !== null;
  const swept = sweepTree({
    rig,
    pose: bearer,
    want: { links: Int32Array.of(on.link), velocities: isMoving },
  });
  if (!swept.success) return swept;
  const { frames, velocities } = swept.value;
  const at: IAutoMovieRigidTransform = linkFrame(frames, on.link);
  if (velocities === null || own.velocity === null)
    return { success: true, value: { ...own, root: relativeTo(at, own.root), velocity: null } };
  const speed = (slot: number) => ({
    x: velocities[6 * on.link + slot]!,
    y: velocities[6 * on.link + slot + 1]!,
    z: velocities[6 * on.link + slot + 2]!,
  });
  const { at: root, velocity }: IMoving = carryMotion(
    invertMotion({ at, velocity: { linear: speed(0), angular: speed(3) } }),
    { at: own.root, velocity: own.velocity },
  );
  return { success: true, value: { ...own, root, velocity } };
}
