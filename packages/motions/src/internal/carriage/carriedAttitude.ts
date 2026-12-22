import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPose } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import type { IHandPhrase } from "../gesture/IHandPhrase";
import { besides } from "../gesture/besides";
import { handPhrase } from "../gesture/handPhrase";
import { handDigits } from "../hand/handDigits";
import type { ICarriage } from "./ICarriage";

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

type Length = IAutoMovieMotionHumanPhases.Length;
type Beat = IHandPhrase.IBeat;

/**
 * Lay a carriage over a length somebody else decides, such as that of a walk.
 *
 * The carriage is reached at `carried` and left at `carriedEnd`. Every second it
 * states is cut out of the whole by the compiler, so the phases last exactly as
 * long as the movement carried through.
 *
 * @param whole The length of that movement.
 * @param carriage The carriage.
 * @returns The phases from `start` to `end` and the operations on them.
 */
export function carriedAttitude(whole: Length, carriage: ICarriage): handPhrase.IPhrase {
  const { hands = [], digits = {}, swings = [], moments = [], settle, release, ...body } = carriage;
  let left: Length = whole;
  /** Cut the next seconds out of what is left of the whole. */
  function cut(lead: number): Length {
    const of: Length = left;
    left = { type: "split", of, lead, exact: true, take: "rest" };
    return { type: "split", of, lead, exact: true, take: "lead" };
  }
  const beats: Beat[] = [{ name: "carried", hands, approach: cut(settle) }];
  const passing: IAutoMovieMotionHumanOperand<string>[] = [];
  for (const { name, after, rise, hold, fall, hands: busy = [], ...moved } of moments) {
    const kept = hands.filter(({ side }) => busy.some((hand) => hand.side === side));
    const free = busy.filter(({ side }) => !hands.some((hand) => hand.side === side));
    beats.push(
      { name, hands: [], approach: cut(after) },
      { name: `${name}Held`, hands: busy.filter((hand) => !free.includes(hand)), approach: cut(rise) },
      { name: `${name}Leave`, hands: [], approach: cut(hold) },
    );
    // A hand that hangs free otherwise leaves its swing for this moment alone.
    if (free.length > 0)
      passing.push(...handPhrase({
        beats: beats.map((beat): Beat => ({ ...beat, hands: beat.name === `${name}Held` ? free : [] })),
        retract: fall,
        back: `${name}End`,
      }).operations);
    beats.push({ name: `${name}End`, hands: kept, approach: cut(fall) });
    passing.push(...besides({
      ...moved, start: name, reached: `${name}Held`, leave: `${name}Leave`, end: `${name}End`,
    }));
  }
  const leaving: Length = cut(release);
  const { clock, operations } = handPhrase({
    beats: [...beats, { name: "carriedEnd", hands: [], approach: left }],
    retract: leaving,
  });
  return {
    clock,
    operations: [
      ...operations,
      ...SIDES.flatMap((side) => {
        const fingers = digits[side];
        if (fingers === undefined) return [];
        const shown = handDigits(side, fingers);
        return [AutoMovieMotionHumanHand.sequence<string>({
          side, back: "end",
          keys: [{ time: "carried", digits: shown, stop: true }, { time: "carriedEnd", digits: shown, stop: true }],
        })];
      }),
      ...besides({ ...body, reached: "carried", leave: "carriedEnd", priority: "base" }),
      ...swings.map(({ angles, repeat }) => AutoMovieMotionHumanPose.add<string>({
        start: "carried", end: "carriedEnd", angles, repeat,
      })),
      ...passing,
    ],
  };
}
