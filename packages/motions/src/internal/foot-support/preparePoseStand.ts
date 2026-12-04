import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanStandSettle } from "../../internal/foot-support/IHumanStandSettle";
import { prepareStandFeetOffset } from "../../internal/foot-support/prepareStandFeetOffset";
import { prepareWriteStandFeet } from "../../internal/foot-support/prepareWriteStandFeet";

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
