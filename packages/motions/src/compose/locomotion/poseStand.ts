import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanStandSettle } from "./IHumanStandSettle";
import { standFeetOffset, writeStandFeet } from "./writeStandFeet";
import { humanFramePoint } from "../../posture/internal/humanFramePoint";

/*
 * A stance's posture at a share of its settling, displaced by its sway and
 * carried by the support it stands on.
 */
export function poseStand(
  body: IAutoMovieMotionHumanBody,
  stand: IHumanStandSettle,
  share: number,
  swayed: IAutoMovieVector3,
  carry?: IAutoMovieMotionHumanSupportCarry.ICarry,
): IAutoMovieMotionHumanPosture {
  const root: IAutoMovieVector3 = [
    standFeetOffset(body, stand.feet, share),
    AutoMovieEngineVector3.scale(stand.initial, share - 1),
    swayed,
  ].reduce(
    AutoMovieEngineVector3.add,
    AutoMovieEngineVector3.lerp(stand.from, stand.middle, share),
  );
  return writeStandFeet(
    body,
    stand.feet,
    {
      root: carry?.point(root) ?? root,
      yaw: stand.feet.yaw + (carry?.yaw ?? 0),
      pitch: 0,
      roll: 0,
      joints: { ...stand.joints },
      limbs: {},
    },
    share,
    carry,
  );
}

/*
 * A sway's displacement from its two unit signals, signed side to side in the
 * acting side's frame, so a left action's sway mirrors a right one's.
 */
export function swayStand(
  stand: IHumanStandSettle,
  side: AutoMovieHumanSide,
  across: number,
  along: number,
): IAutoMovieVector3 {
  return humanFramePoint(
    { origin: { x: 0, y: 0, z: 0 }, yaw: stand.feet.yaw },
    {
      x: (side === "left" ? -1 : 1) * stand.sway * Math.SQRT2 * across,
      y: 0,
      z: stand.sway * Math.SQRT2 * along,
    },
  );
}
