import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanManipulate,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanTypeText,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { TRAVEL as HUMAN_TYPING_PASSAGE_TRAVEL } from "../device-touch/human-typing-passage/TRAVEL";
import { board as humanTypingPassageBoard } from "../device-touch/human-typing-passage/board";
import { key as humanTypingPassageKey } from "../device-touch/human-typing-passage/key";
import { prepareJitter as humanSkillPrepareJitter } from "../striking-timing/human-skill/prepareJitter";
import { MANIPULATE_REACH_SHARE } from "./MANIPULATE_REACH_SHARE";
import { readManipulateInterval } from "./readManipulateInterval";

/**
 * The presses of a sequence, with their sites, digits and times.
 * Parameter context: The action's context.
 * Returns: The presses, in order.
 */
export function readManipulatePresses(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanManipulate.IParams>,
): IAutoMovieMotionHumanManipulate.IPress[] {
  const params: IAutoMovieMotionHumanManipulate.IParams = context.params;
  const read: IAutoMovieMotionHumanPropReader = context.prop(params.prop);
  const frame: IAutoMovieRigidTransform = read.frame(context.offset);
  const side: AutoMovieHumanSide = params.hand === "left" ? "left" : "right";

  // A text on a keyboard: each key's site from typing's layout and its
  // digit from the touch-typing chart.
  const given: IAutoMovieMotionHumanManipulate.IContactAt[] =
    params.text !== undefined
      ? typed(context, params.text)
      : (params.contacts ?? []).map(
          (
            c: IAutoMovieMotionHumanManipulate.IContact,
          ): IAutoMovieMotionHumanManipulate.IContactAt => {
            const affordance: IAutoMovieAffordance = site(
                read.prop,
                c.site,
              );
              const placed: ISequenceGivenPlaced = {
                point: AutoMovieEngineVector3.add(
                  frame.position,
                  AutoMovieEngineQuaternion.rotateVector(
                    frame.rotation,
                    affordance.frame.translation,
                  ),
                ),
                normal: AutoMovieEngineQuaternion.rotateVector(
                  AutoMovieEngineQuaternion.multiply(
                    frame.rotation,
                    affordance.frame.rotation,
                  ),
                  { x: 0, y: 1, z: 0 },
                ),
                travel: affordance.travel,
              };
            return {
              ...c,
              ...((c.digit ?? params.digit) === undefined
                ? {}
                : { digit: c.digit ?? params.digit }),
              point: placed.point,
              normal: placed.normal,
              depth: c.depth ?? placed.travel ?? HUMAN_TYPING_PASSAGE_TRAVEL,
            };
          },
        );
  if (given.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "contacts",
      value: 0,
      reason: "a keyed sequence needs at least one contact",
      fix: "give contacts or a text",
    });
  const timed: number = given.filter(
    (c: IAutoMovieMotionHumanManipulate.IContactAt): boolean =>
      c.time !== undefined,
  ).length;
  if (timed !== 0 && timed !== given.length)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "contacts.at",
      value: timed,
      reason: `${timed} of ${given.length} contacts give a time`,
      fix: "give every contact a time, or none",
    });

  // Times from skill: typing's interval with its variability.
  const span: number = readManipulateInterval(context);
  let clock: number = MANIPULATE_REACH_SHARE * span;
  const jitter: ReturnType<typeof humanSkillPrepareJitter> =
    humanSkillPrepareJitter(context.skill);
  const times: number[] = [];
  for (const [i, c] of given.entries()) {
    if (c.time !== undefined) {
      times.push(c.time);
      continue;
    }
    times.push(clock);
    clock += jitter(context.random(`press${i}`), span);
  }

  // The fingering, hand by hand.
  const sides: AutoMovieHumanSide[] = given.map(
    (c: IAutoMovieMotionHumanManipulate.IContactAt): AutoMovieHumanSide =>
      c.hand ?? side,
  );
  const digits: readonly IAutoMovieMotionHumanManipulate.Finger[] =
    AutoMovieMotionHumanHand.fingering(context, {
      type: "sites",
      contacts: given.map(
        (
          c: IAutoMovieMotionHumanManipulate.IContactAt,
          i: number,
        ): IAutoMovieMotionHumanHand.ISiteContact => ({
          target: {
            type: "world",
            transform: {
              position: c.point,
              rotation: AutoMovieEngineMath.rotationBetween(
                { x: 0, y: 1, z: 0 },
                c.normal,
              ),
            },
          },
          travel: c.depth,
          side: sides[i]!,
          ...(c.digit === undefined ? {} : { digit: `${c.digit}Tip` }),
        }),
      ),
    }).map(
      (
        assigned: IAutoMovieMotionHumanHand.IAssignment,
      ): IAutoMovieMotionHumanManipulate.Finger =>
        assigned.digit === "thumbTip"
          ? "thumb"
          : assigned.digit === "indexTip"
            ? "index"
            : assigned.digit === "middleTip"
              ? "middle"
              : assigned.digit === "ringTip"
                ? "ring"
                : "little",
    );
  return given.map(
    (
      c: IAutoMovieMotionHumanManipulate.IContactAt,
      i: number,
    ): IAutoMovieMotionHumanManipulate.IPress => ({
      side: sides[i]!,
      digit: digits[i]!,
      site: c.point,
      normal: c.normal,
      time: times[i]!,
      depth: c.depth,
    }),
  );
}

/**
 * The record of `ISequenceGivenPlaced`'s site.
 */
type ISequenceGivenPlaced = {
  point: IAutoMovieVector3;
  normal: IAutoMovieVector3;
  travel: number | undefined;
};

/**
 * The touch-typing chart: each letter's finger on the standard home row (left
 * hand on ASDF, right on JKL;), the space under the right thumb.
 */
function chart(
  letter: string,
):
  | readonly [AutoMovieHumanSide, IAutoMovieMotionHumanManipulate.Finger]
  | undefined {
  switch (letter) {
    case "q":
    case "a":
    case "z":
      return ["left", "little"];
    case "w":
    case "s":
    case "x":
      return ["left", "ring"];
    case "e":
    case "d":
    case "c":
      return ["left", "middle"];
    case "r":
    case "f":
    case "v":
    case "t":
    case "g":
    case "b":
      return ["left", "index"];
    case "y":
    case "h":
    case "n":
    case "u":
    case "j":
    case "m":
      return ["right", "index"];
    case "i":
    case "k":
      return ["right", "middle"];
    case "o":
    case "l":
      return ["right", "ring"];
    case "p":
      return ["right", "little"];
    case " ":
      return ["right", "thumb"];
    default:
      return undefined;
  }
}

/**
 * The affordance a contact names, refused with the prop's sites when it has
 * none by that id.
 */
function site(
  prop: IAutoMovieMotionHumanProp,
  id: string,
): IAutoMovieAffordance {
  const affordances: readonly IAutoMovieAffordance[] = prop.affordances ?? [];
  const found: IAutoMovieAffordance | undefined = affordances.find(
    (a: IAutoMovieAffordance): boolean => a.id === id,
  );
  if (found === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "contacts.site",
      value: id,
      feasible: {
        kind: "alternatives",
        values: affordances.map((a: IAutoMovieAffordance): string => a.id),
      },
      reason: `${prop.subject} has no site ${id}`,
      fix: "press one of the prop's affordances",
    });
  return found;
}

/**
 * The record of `ITypedKey`'s site.
 */
type ITypedKey = { at: IAutoMovieVector3; side: AutoMovieHumanSide };

/**
 * A text's presses on a keyboard prop: typing's key layout, the chart's digits.
 */
function typed(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanManipulate.IParams>,
  text: string,
): IAutoMovieMotionHumanManipulate.IContactAt[] {
  const board: IAutoMovieMotionHumanTypeText.IBoard = humanTypingPassageBoard(
    context,
    context.params.prop,
  );
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
    { x: 0, y: 1, z: 0 },
  )(board.yaw);
  return [...text].map(
    (letter: string): IAutoMovieMotionHumanManipulate.IContactAt => {
      const key: ITypedKey = humanTypingPassageKey(letter);

      // A named digit types every key with the hand on the key's side, as two-
      // finger typing does; otherwise the touch-typing chart assigns it.
      const digit: IAutoMovieMotionHumanManipulate.Finger | undefined =
        context.params.digit;
      const entry:
        | readonly [AutoMovieHumanSide, IAutoMovieMotionHumanManipulate.Finger]
        | undefined =
        digit !== undefined ? [key.side, digit] : chart(letter.toLowerCase());
      return {
        site: letter,
        ...(entry === undefined ? {} : { hand: entry[0], digit: entry[1] }),
        point: AutoMovieEngineVector3.add(
          board.at,
          AutoMovieEngineQuaternion.rotateVector(turn, key.at),
        ),
        normal: { x: 0, y: 1, z: 0 },
        depth: HUMAN_TYPING_PASSAGE_TRAVEL,
      };
    },
  );
}
