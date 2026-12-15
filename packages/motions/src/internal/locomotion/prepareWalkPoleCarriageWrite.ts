import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { walkPoleFrameWrite } from "../pole-vault/walkPoleFrameWrite";
import type { IPrepareWalkPoleCarriageWriteCarried as ICarried } from "./IPrepareWalkPoleCarriageWriteCarried";
import type { IWalkPoleCarriageHold } from "./IWalkPoleCarriageHold";
import { prepareWalkPoleCarriageWriteCarried as prepareCarried } from "./prepareWalkPoleCarriageWriteCarried";

/**
 * The posture with each holding hand's goal at a second of the walk: the
 * line's elevation then (`CARRY`, lowered to a plant by the cut, never so low
 * the end nears the floor), turned about the fulcrum and from across the body
 * to straight ahead, placed by the holds and carried by the root and the
 * heading.
 * @param body The body.
 * @param holds The carried props.
 * @returns The posture with those hands' goals, read at the walk's posture and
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
