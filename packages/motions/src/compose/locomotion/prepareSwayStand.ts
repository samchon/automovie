import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import type { IHumanStandSettle } from "../../internal/foot-support/IHumanStandSettle";

/*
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
  const aside: number = (side === "left" ? -1 : 1) * stand.sway * Math.SQRT2;
  const ahead: number = stand.sway * Math.SQRT2;
  return (across, along) =>
    place({ x: aside * across, y: 0, z: ahead * along });
}
