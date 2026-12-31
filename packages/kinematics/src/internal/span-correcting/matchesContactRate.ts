import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { holdOf } from "../contact-resting/holdOf";
import type { IMoving } from "../frame-moving/IMoving";
import { WORLD } from "../frame-moving/WORLD";
import { carryMotion } from "../frame-moving/carryMotion";
import { frameOfLink } from "../frame-moving/frameOfLink";
import { restMotion } from "../frame-moving/restMotion";
import { velocityOfLink } from "../frame-moving/velocityOfLink";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";

/**
 * Whether a constant frame hold already follows the movement.
 *
 * Translation is common to every point. Only a joint on the path to a
 * frame or a turning root needs a sweep to that link. With a turning
 * reference the relative speed also depends on the arm between the
 * frames. Leave that and changing directions to the rate solve.
 */
export function matchesContactRate(
  { passes, reads, staging }: ITimed,
  pose: IAutoMovieResolvedPose,
  number: number,
): IAutoMovieStagingResult<boolean> {
  const { statement, frames } = staging.statements[number]!;
  const ask: IAutoMovieStagingResult<boolean> = { success: true, value: false };
  if (statement.type !== "relation" || statement.meet !== "frames" ||
    statement.begin?.speed !== undefined || statement.end?.speed !== undefined) return ask;
  const hold: ReturnType<typeof holdOf> = holdOf(staging, number);
  for (const direction of Object.values(hold))
    if (direction !== undefined && direction.type !== "open" && direction.type !== "kept" &&
      (direction.type !== "held" ||
        typeof direction.value !== "number")) return ask;
  const speeds: IAutoMovieVector3[] = [];
  for (const frame of frames.slice(0, 2)) {
    if (frame.type !== "fixed") return ask;
    if (frame.body < 0) {
      speeds.push(WORLD.velocity.linear);
      continue;
    }
    const body: IAutoMovieResolvedPose.IBody | undefined = pose.bodies.find(
      (one) => one.body === frame.body,
    );
    const { rig } = staging.bodies[frame.body]!;
    if (
      !body?.velocity ||
      !body.rates ||
      body.parted ||
      rig.couplings.length > 0
    )
      return ask;
    const use: IAutoMovieResolvedPart.IUnknown | undefined = reads.statements[number]!.unknowns.find(
      (one) => one.body === frame.body,
    );
    let velocity: IMoving["velocity"] = body.velocity;
    if (!AutoMovieGeometryVector3.equals(velocity.angular, WORLD.velocity.angular) ||
      use?.coordinates.some((coordinate) => body.rates![coordinate] !== 0)) {
      const { link } = frame;
      const swept: ReturnType<IPasses["sweepTree"]> = passes.sweepTree({
        rig,
        pose: body,
        want: { links: Int32Array.of(link), velocities: true },
      });
      if (!swept.success) return swept;
      velocity = carryMotion({
        at: frameOfLink(swept.value.frames, link),
        velocity: velocityOfLink(swept.value.velocities!, link),
      }, restMotion(frame.transform)).velocity;
      if (!AutoMovieGeometryVector3.equals(velocity.angular, WORLD.velocity.angular) && (speeds.length === 0 ||
        hold.turnX?.type !== "open" || hold.turnY?.type !== "open" || hold.turnZ?.type !== "open"))
        return ask;
    }
    speeds.push(velocity.linear);
  }
  return { success: true, value: AutoMovieGeometryVector3.equals(speeds[0]!, speeds[1]!) };
}
