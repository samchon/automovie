import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { humanFrameTurn } from "../reference-frames/humanFrameTurn";
import type { IWalkPoleCarriageHold } from "./IWalkPoleCarriageHold";
import { type IWalkPoleFrameGoal } from "./IWalkPoleFrameGoal";
import { WALK_FOOT_CLEARANCE } from "../../internal/walk-foot-contacts/WALK_FOOT_CLEARANCE";
import { WALK_POLE_CARRIAGE_CARRY } from "./WALK_POLE_CARRIAGE_CARRY";
import { preparePlaceWalkPoleFrame } from "./preparePlaceWalkPoleFrame";
import { prepareWalkPoleCarriageLine as prepareLine } from "./prepareWalkPoleCarriageLine";
import { walkPoleCarriageDegrees as degrees } from "./walkPoleCarriageDegrees";
import { walkPoleFrameWrite } from "../pole-vault/walkPoleFrameWrite";

/*
 * The posture with each holding hand's goal at a second of the walk: the
 * line's elevation then (`CARRY`, lowered to a plant by the cut, never so low
 * the end nears the floor), turned about the fulcrum and from across the body
 * to straight ahead, placed by the holds and carried by the root and the
 * heading.
 * Parameter body: The body.
 * Parameter holds: The carried props.
 * Returns: The posture with those hands' goals, read at the walk's posture and
 * its second.
 */
export function prepareWalkPoleCarriageWrite(
  body: IAutoMovieMotionHumanBody,
  holds: readonly IWalkPoleCarriageHold[],
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanPosture {
  if (holds.length === 0)
    return (
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture => posture;
  const leftBend: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
    AutoMovieMotionHumanBend.prepareHang(body, "left");
  const rightBend: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
    AutoMovieMotionHumanBend.prepareHang(body, "right");
  const carried: readonly ICarried[] = holds.map(prepareCarried);
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture =>
    carried.reduce(
      (
        written: IAutoMovieMotionHumanPosture,
        goals: ICarried,
      ): IAutoMovieMotionHumanPosture =>
        walkPoleFrameWrite(
          written,
          goals(posture, t),
          (side: AutoMovieHumanSide): IAutoMovieVector3 =>
            (side === "left" ? leftBend : rightBend)(posture),
        ),
      posture,
    );
}

/*
 * A carried prop's hands' goals at the walk's posture and its second.
 */
type ICarried = (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IWalkPoleFrameGoal[];

/*
 * A carried prop's hands' goals.
 */
function prepareCarried({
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

/*
 * How far a prop is lowered to a plant at a second.
 */
function prepareDropped(time: number): (t: number) => number {
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): number =>
    share(time > 0 ? Math.min(1, Math.max(0, t / time)) : 1);
}
