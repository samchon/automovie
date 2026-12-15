import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionTarget,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanDefaults";

/**
 * Compute the side-on archery trunk twist in degrees relative to the entry
 * heading so the bow shoulder turns toward forward, broadside or rearward
 * (Parthian) targets without exceeding the spine's comfortable twist range.
 */
export function archeryTrunkTwist(
  context: IAutoMovieMotionHumanActionContext,
  bowHand: AutoMovieHumanSide,
  target: IAutoMovieMotionTarget | undefined,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  const bowSideSign: number = bowHand === "left" ? 1 : -1;
  const maxTwist: number = Math.min(
    35,
    AutoMovieMotionHumanDefaults.number(context, { key: "gaze.trunkYaw" }).value,
  );
  if (target === undefined)
    return { success: true, value: -bowSideSign * maxTwist };

  const aimed: ReturnType<ReturnType<typeof context.prepareAim>> =
    context.prepareAim(target)(context.offset);
  if (!aimed.success) return aimed;

  const root: IAutoMovieVector3 = context.entry.posture.root;
  const dx: number = aimed.value.point.x - root.x;
  const dz: number = aimed.value.point.z - root.z;
  const horizontal: number = Math.hypot(dx, dz);
  if (horizontal <= 1e-6)
    return { success: true, value: -bowSideSign * maxTwist };

  const worldBearing: number = (Math.atan2(dx, dz) * 180) / Math.PI;
  const relativeBearing: number = wrapDegrees(
    worldBearing - context.entry.posture.yaw,
  );
  const idealTwist: number = wrapDegrees(relativeBearing - bowSideSign * 90);
  const clamped: number = Math.max(-maxTwist, Math.min(maxTwist, idealTwist));
  return {
    success: true,
    value: clamped,
    ...(aimed.warnings === undefined ? {} : { warnings: aimed.warnings }),
  };
}

/** Wrap an angle in degrees to `(-180, 180]`. */
function wrapDegrees(angle: number): number {
  let wrapped: number = ((angle + 180) % 360 + 360) % 360 - 180;
  if (wrapped <= -180) wrapped += 360;
  return wrapped;
}
