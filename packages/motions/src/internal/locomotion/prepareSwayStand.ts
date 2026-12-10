import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanStandSettle } from "../foot-support/IHumanStandSettle";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";

/**
 * A sway's displacement from its two unit signals, signed side to side in the
 * acting side's frame, so a left action's sway mirrors a right one's.
 */
export function prepareSwayStand(
  stand: IHumanStandSettle,
  side: AutoMovieHumanSide,
): (across: number, along: number) => IAutoMovieVector3 {
  const place: ReturnType<typeof prepareHumanFramePoint> =
    prepareHumanFramePoint({
      origin: { x: 0, y: 0, z: 0 },
      yaw: stand.feet.yaw,
    });
  const amplitude: number = stand.sway * Math.SQRT2;
  // This amplitude is multiplied by every signed sway sample. An unbounded
  // or unordered displacement cannot make a root track.
  if (!Number.isFinite(amplitude))
    throw new AutoMovieMotionHumanRefusal({
      structural: true,
      kind: "parameter",
      axis: "sway",
      value: stand.sway,
      reason: "the sway has no representable standing displacement",
      fix: "give a sway amplitude the stance can represent in metres",
    });
  AutoMovieMotionHumanRefusal.Bound.least("sway", stand.sway, 0, "m");
  const aside: number = side === "left" ? -amplitude : amplitude;
  return (across, along) => place({ x: aside * across, y: 0, z: amplitude * along });
}
