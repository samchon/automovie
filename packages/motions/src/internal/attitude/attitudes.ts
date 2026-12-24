import type {
  AutoMovieHumanSide,
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionHumanExpressionKey,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

import { AutoMovieMotionHumanFaceExpression } from "../../primitives/human/authoring/face/AutoMovieMotionHumanFaceExpression";
import { repeated } from "../carriage/repeated";
import type { IHandPhrase } from "../gesture/IHandPhrase";
import { besides } from "../gesture/besides";
import { handPhrase } from "../gesture/handPhrase";
import type { IAttitude } from "./IAttitude";

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** The face of an attitude that states none. */
const STILL: IAutoMovieExpressionRecipe = {
  name: "still",
  bases: [],
  channels: {},
};

/**
 * Pass through attitudes, each of which comes as the one before goes.
 *
 * @param turns The attitudes in order, at least one.
 * @param retract Seconds from the last one back to the entered posture.
 * @returns The phases from `start` to `end` and the operations on them.
 * @todo Waits for consecutive attitudes that the compiler blends. Then each attitude is
 *   stated by itself, and which hands stay between two of them is found there.
 */
export function attitudes(
  turns: readonly IAttitude[],
  retract: number,
): handPhrase.IPhrase {
  const beats: readonly IHandPhrase.IBeat[] = turns.map(
    ({ name, approach, hold, hands = [] }) => ({
      name,
      approach,
      hold,
      hands,
    }),
  );
  const { clock } = handPhrase({
    beats: beats.map((beat) => ({ ...beat, hands: [] })),
    retract,
  });
  const next = (index: number): string => turns[index + 1]?.name ?? "end";
  return {
    clock,
    operations: [
      ...turns.flatMap((_, first) => raised(beats, first, next)),
      ...turns.flatMap((
        { name, approach, hold, hands, swings = [], face, ...body },
        index,
      ) => [
        ...besides({
          ...body,
          ...(index === 0 ? {} : { start: `${turns[index - 1]!.name}Leave` }),
          reached: name, leave: `${name}Leave`, end: next(index),
        }),
        ...repeated(swings, name, `${name}Leave`),
      ]),
      ...shown(turns),
    ],
  };
}

/** The hands that go up at one attitude, each until the first one that leaves it out. */
function raised(
  beats: readonly IHandPhrase.IBeat[],
  first: number,
  next: (index: number) => string,
): readonly IAutoMovieMotionHumanOperand<string>[] {
  const named = (index: number, side: AutoMovieHumanSide): boolean =>
    beats[index]?.hands.some((hand) => hand.side === side) ?? false;
  const last = (side: AutoMovieHumanSide): number => {
    let index: number = first;
    while (named(index + 1, side)) ++index;
    return index;
  };
  const opened = SIDES.filter(
    (side) => named(first, side) && !named(first - 1, side),
  );
  // Hands that go down together stay one movement of both arms.
  return [...new Set(opened.map(last))].flatMap((until) => handPhrase({
    beats: beats.slice(0, until + 1).map((beat, index) => ({
      ...beat,
      hands: index < first ? [] : beat.hands.filter(({ side }) => opened.includes(side) && last(side) === until),
    })),
    back: next(until),
  }).operations);
}

/** One face that runs through those of all attitudes, so no two of them meet on a channel. */
function shown(
  turns: readonly IAttitude[],
): readonly IAutoMovieMotionHumanOperand<string>[] {
  if (turns.every(({ face }) => face === undefined)) return [];
  const keys = turns.flatMap(
    ({ name, face = STILL }): IAutoMovieMotionHumanExpressionKey<string>[] => [
      { time: name, target: face, weight: 1 },
      { time: `${name}Leave`, target: face, weight: 1 },
    ],
  );
  return [
    AutoMovieMotionHumanFaceExpression.expression<string>({
      face: {
        type: "keys",
        keys: [
          { time: "start", target: STILL, weight: 0 },
          ...keys,
          { time: "end", target: STILL, weight: 0 },
        ],
      },
    }),
  ];
}
