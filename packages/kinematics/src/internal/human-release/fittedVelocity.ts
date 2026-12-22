import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { carriedMotion } from "../projectile-flight/carriedMotion";
import type { IFittedRelease } from "../projectile-flight/IFittedRelease";
import type { IReleaseSwing } from "./IReleaseSwing";

/** Read the velocity that the solved arm gives the prop at its release. */
export function fittedVelocity(
  reader: Reader,
  { row, prop, delivery, time, sphere, attitude }: NonNullable<IReleaseSwing["release"]>,
): IAutoMovieResult<IFittedRelease, IAutoMovieCompilerFinding, null> {
  const grips: Reader.ICustody[] = reader.custody.filter((grip) =>
    grip.prop === prop && grip.interval.start < time && grip.interval.end > delivery);
  const grip: Reader.ICustody | undefined = grips[0];
  if (grips.length !== 1 || !grip || grip.interval.start > delivery || grip.interval.end !== time || grip.moving)
    return motionFailure("motion.release", "conflict", prop, "one rigid grip until release",
      "The fitted arm no longer carries the prop through the delivery.", [row.performer, row.action, prop]);
  const frame: ReturnType<Reader["prop"]> = reader.prop(prop, { filmSecond: time, side: "left" });
  if (!frame.success) return motionFailure("motion.release", "reference", prop, "a measured left limit of the prop",
    frame.errors[0]!.reason, [row.performer, row.action, prop]);
  const motion: ReturnType<typeof carriedMotion> = carriedMotion({ row, prop, time, frame: frame.value }, reader,
    { body: null, ...(sphere && { sphere }) });
  return motion.success
    ? { success: true, value: { velocity: motion.value.velocity, ...(attitude && { attitude }) } } : motion;
}
