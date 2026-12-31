import type {
  AutoMovieBodySide,
  IAutoMovieDirections,
} from "@automovie/interface";

import type { IAutoMovieMotionBend } from "../../primitives/act/IAutoMovieMotionBend";
import type { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionFrame } from "../../templates/AutoMovieMotionFrame";
import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";
import { grip } from "../handling/grip";
import { bounded } from "../statement/bounded";
import { SIDES } from "../whole-body/SIDES";
import { armBends } from "../whole-body/armBends";
import type { IExerciseCourse } from "./IExerciseCourse";

/**
 * What both hands do at each position of an exercise, each as that position states it.
 *
 * @param loads Hands that hold a weight, whose fingers are round it all the time.
 * @param poses The positions in order.
 */
export function armsOf(
  body: IAutoMovieMotionBody,
  loads: Readonly<Partial<Record<AutoMovieBodySide, string>>>,
  poses: readonly IExerciseCourse.IPose[],
): readonly armsOf.IArms[] {
  return poses.map(({ arms, hands = {}, meets = [] }) => {
    const shown = SIDES.map((side) => {
      const { at, arm, fingers = {} }: IExerciseCourse.IHand = hands[side] ?? { arm: arms };
      return {
        side,
        at,
        arm: at === undefined ? arm : undefined,
        fingers: loads[side] === undefined ? fingers : {},
      };
    });
    return {
      ends: [
        ...shown.flatMap(({ side, at: place }) => (place === undefined ? [] : [{ end: AutoMovieMotionFrame.on(body, `${side}Palm`), target: grip.placeFor({ ...place, body, side }), hold: NEARLY }])),
        ...meets.map(([end, target, hold]) => ({ end: AutoMovieMotionFrame.on(body, end), target, hold })),
      ],
      bends: shown.flatMap(({ side, arm, fingers }) => [
        ...(arm === undefined ? [] : armBends({ body, side }, arm)),
        ...grip.bends({ body, side }, fingers),
      ]),
    };
  });
}
export namespace armsOf {
  /** Where hands and other ends are, and how arms and fingers are bent. */
  export interface IArms {
    readonly ends: readonly AutoMovieMotionReach.ITarget[];
    readonly bends: readonly IAutoMovieMotionBend[];
  }
}

/** A hand in the air says the same within ten degrees. */
const TEN = bounded(10);
const NEARLY: IAutoMovieDirections = { turnX: TEN, turnY: TEN, turnZ: TEN };
