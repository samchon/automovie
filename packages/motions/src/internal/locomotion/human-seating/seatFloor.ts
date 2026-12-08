import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { floor as humanSupportFrameFloor } from "../../carrier-support/human-support-frame/floor";

/** Read the level of known floor plants as the reference for the seat clock. */
export function seatFloor({
  body,
  entry,
}: Pick<IAutoMovieMotionHumanActionContext, "body" | "entry">): number {
  const displayed: number = humanSupportFrameFloor(body, entry);
  if (entry.base.kind !== "standing") return displayed;
  let level: number | undefined;
  for (const side of ["left", "right"] as const) {
    if (!entry.feet[side].planted) continue;
    const support: IAutoMovieMotionHumanContactWindow.ISupport | undefined =
      entry.supports.find(
        (contact): boolean =>
          contact.kind === "plant" && contact.part === `${side}Foot`,
      )?.support;
    if (support?.kind !== "ground") return displayed;
    const frame: IAutoMovieRigidTransform | undefined = support.frame;
    if (
      frame !== undefined &&
      (frame.rotation.x !== 0 || frame.rotation.z !== 0)
    )
      return displayed;
    const height: number = frame?.position.y ?? support.height ?? 0;
    if (level !== undefined && level !== height) return displayed;
    level = height;
  }
  // An admitted rendered sole may differ by the foot fit's spatial
  // resolution. The floor plane, rather than that residual, sets the clock.
  return level !== undefined &&
    Math.abs(displayed - level) <= AutoMovieEngineFilmTolerance.REFINEMENT
    ? level
    : displayed;
}
