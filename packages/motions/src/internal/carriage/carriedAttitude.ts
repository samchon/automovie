import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import type { IHandPhrase } from "../gesture/IHandPhrase";
import { besides } from "../gesture/besides";
import { handPhrase } from "../gesture/handPhrase";
import { handDigits } from "../hand/handDigits";
import type { ICarriage } from "./ICarriage";
import { repeated } from "./repeated";

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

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
 * @todo Waits for consecutive attitudes that the compiler blends. Then the carriage and
 *   each moment in it are stated by themselves over the length of the movement.
 */
export function carriedAttitude(
  whole: Length,
  carriage: ICarriage,
): handPhrase.IPhrase {
  const { hands = [], digits = {}, swings = [], moments = [], settle, release, ...body } = carriage;
  let left: Length = whole;
  /** Cut the next seconds out of what is left of the whole. */
  function cut(lead: Length): Length {
    const of: Length = left;
    left = { type: "split", of, lead, exact: true, take: "rest" };
    return { type: "split", of, lead, exact: true, take: "lead" };
  }
  const beats: Beat[] = [{ name: "carried", hands, approach: cut(settle) }];
  const passing: IAutoMovieMotionHumanOperand<string>[] = [];
  const names: Record<string, string> = {};
  for (
    const { name, after, rise, hold, fall, hands: busy = [], strokes, swings: passed = [], ...moved } of
    moments
  ) {
    const kept = hands.filter(({ side }) =>
      busy.some((hand) => hand.side === side),
    );
    const free = busy.filter(
      ({ side }) => !hands.some((hand) => hand.side === side),
    );
    beats.push({ name, hands: [], approach: cut(after) });
    const held: Beat = {
      name: `${name}Held`,
      hands: busy.filter((hand) => !free.includes(hand)),
      approach: cut(rise),
    };
    if (strokes === undefined)
      beats.push(held, { name: `${name}Leave`, hands: [], approach: cut(hold) });
    else {
      beats.push({ ...held, repeat: { count: strokes, within: cut(hold) } });
      names[`${name}HeldEnd`] = `${name}Leave`;
    }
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
    }), ...repeated(passed, `${name}Held`, `${name}Leave`));
  }
  const leaving: Length = cut(release);
  const { clock, operations } = handPhrase({
    beats: [...beats, { name: "carriedEnd", hands: [], approach: left }],
    retract: leaving,
  });
  return {
    clock: { ...clock, ...(Object.keys(names).length === 0 ? {} : { names }) },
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
      ...repeated(swings, "carried", "carriedEnd"),
      ...passing,
    ],
  };
}
type Length = IAutoMovieMotionHumanPhases.Length;

type Beat = IHandPhrase.IBeat;
