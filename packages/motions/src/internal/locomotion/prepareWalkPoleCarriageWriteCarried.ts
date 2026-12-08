import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFrameTurn } from "../reference-frames/humanFrameTurn";
import { WALK_FOOT_CLEARANCE } from "../walk-foot-contacts/WALK_FOOT_CLEARANCE";
import type { IPrepareWalkPoleCarriageWriteCarried as ICarried } from "./IPrepareWalkPoleCarriageWriteCarried";
import type { IWalkPoleCarriageHold } from "./IWalkPoleCarriageHold";
import type { IWalkPoleFrameGoal } from "./IWalkPoleFrameGoal";
import { WALK_POLE_CARRIAGE_CARRY } from "./WALK_POLE_CARRIAGE_CARRY";
import { preparePlaceWalkPoleFrame } from "./preparePlaceWalkPoleFrame";
import { prepareWalkPoleCarriageLine as prepareLine } from "./prepareWalkPoleCarriageLine";
import { prepareWalkPoleCarriageWriteDropped as prepareDropped } from "./prepareWalkPoleCarriageWriteDropped";
import { walkPoleCarriageDegrees as degrees } from "./walkPoleCarriageDegrees";

/**
 * A carried prop's hands' goals.
 */
export function prepareWalkPoleCarriageWriteCarried({
  pole,
  shoulders,
  fulcrum,
  across,
  drop,
}: IWalkPoleCarriageHold): ICarried {
  const line: ReturnType<typeof prepareLine> = prepareLine(pole.hands[0]!.side);
  const place: ReturnType<typeof preparePlaceWalkPoleFrame> =
    preparePlaceWalkPoleFrame(pole);
  const reach: number = pole.length - pole.fulcrum;
  const lowered: number =
    (drop?.elevation ?? WALK_POLE_CARRIAGE_CARRY) - WALK_POLE_CARRIAGE_CARRY;
  const ratioAt: (t: number) => number =
    drop === undefined ? (): number => 0 : prepareDropped(drop.time);
  return (
    { root, yaw }: IAutoMovieMotionHumanPosture,
    t: number,
  ): IWalkPoleFrameGoal[] => {
    const heading: IAutoMovieQuaternion = humanFrameTurn(yaw);
    function world(local: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        root,
        AutoMovieEngineQuaternion.rotateVector(heading, local),
      );
    }
    const ratio: number = ratioAt(t);
    const floor: number = degrees(
      Math.asin(
        Math.max(
          -1,
          Math.min(1, (WALK_FOOT_CLEARANCE - root.y - fulcrum.y) / reach),
        ),
      ),
    );
    const along: IAutoMovieVector3 = line(
      Math.max(floor, WALK_POLE_CARRIAGE_CARRY + lowered * ratio),
      across * (1 - ratio),
    );
    return place(
      world(
        AutoMovieEngineVector3.subtract(
          fulcrum,
          AutoMovieEngineVector3.scale(along, pole.fulcrum),
        ),
      ),
      AutoMovieEngineQuaternion.rotateVector(heading, along),
      (side: AutoMovieHumanSide): IAutoMovieVector3 =>
        world(side === "left" ? shoulders.left : shoulders.right),
    );
  };
}
