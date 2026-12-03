import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanStandSettle } from "./IHumanStandSettle";
import { prepareStandFeetOffset, prepareWriteStandFeet } from "./writeStandFeet";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";

/*
 * A stance's posture at a ratio of its settling, displaced by its sway and
 * carried by the support it stands on.
 */
export function preparePoseStand(
  body: IAutoMovieMotionHumanBody,
  stand: IHumanStandSettle,
): (
  ratio: number,
  swayed: IAutoMovieVector3,
  carry?: IAutoMovieMotionHumanSupportCarry.ICarry,
) => IAutoMovieMotionHumanPosture {
  const { feet, initial, joints }: IHumanStandSettle = stand;
  const rootAt: (u: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(stand.from, stand.middle);
  const offsetAt: ReturnType<ReturnType<typeof prepareStandFeetOffset>> =
    prepareStandFeetOffset(body)(feet);
  const write: ReturnType<ReturnType<typeof prepareWriteStandFeet>> =
    prepareWriteStandFeet(body)(feet);
  return (ratio, swayed, carry) => {
    const root: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(rootAt(ratio), offsetAt(ratio)),
        AutoMovieEngineVector3.scale(initial, ratio - 1),
      ),
      swayed,
    );
    return write(
      {
        root: carry?.point(root) ?? root,
        yaw: feet.yaw + (carry?.yaw ?? 0),
        pitch: 0,
        roll: 0,
        joints: { ...joints },
        limbs: {},
      },
      ratio,
      carry,
    );
  };
}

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
