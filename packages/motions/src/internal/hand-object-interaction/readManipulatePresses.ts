import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanManipulate,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { prepareJitter as humanSkillPrepareJitter } from "../striking-timing/human-skill/prepareJitter";
import { MANIPULATE_REACH_SHARE } from "./MANIPULATE_REACH_SHARE";
import { prepareManipulateSiteContacts } from "./prepareManipulateSiteContacts";
import { prepareManipulateTypedContacts } from "./prepareManipulateTypedContacts";
import { readManipulateInterval } from "./readManipulateInterval";

/** Resolve the digits and times of the playable prefix of a keyed sequence. */
export function readManipulatePresses(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanManipulate.IParams>,
  span: number = readManipulateInterval(context),
): IAutoMovieResult<
  readonly IAutoMovieMotionHumanManipulate.IPress[],
  IAutoMovieMotionError,
  readonly IAutoMovieMotionHumanManipulate.IPress[] | null
> {
  const params: IAutoMovieMotionHumanManipulate.IParams = context.params;
  const side: AutoMovieHumanSide = params.hand === "left" ? "left" : "right";
  const contacts: IAutoMovieResult<
    readonly IAutoMovieMotionHumanManipulate.IContactAt[],
    IAutoMovieMotionError,
    readonly IAutoMovieMotionHumanManipulate.IContactAt[] | null
  > =
    params.text !== undefined
      ? prepareManipulateTypedContacts(context, params.text)
      : prepareManipulateSiteContacts(context, context.prop(params.prop));
  const given: typeof contacts.value = contacts.value;
  if (given === null || given.length === 0) {
    if (!contacts.success) return { ...contacts, value: null };
    return refuseHumanMotion({
      kind: "parameter",
      axis: "contacts",
      value: 0,
      reason: "a keyed sequence needs at least one contact",
      fix: "give contacts or a text",
    }, context.offset);
  }
  const timed: number = given.filter(
    (c: IAutoMovieMotionHumanManipulate.IContactAt): boolean =>
      c.time !== undefined,
  ).length;
  if (timed !== 0 && timed !== given.length) {
    if (!contacts.success) return { ...contacts, value: null };
    return refuseHumanMotion({
      kind: "parameter",
      axis: "contacts.at",
      value: timed,
      reason: `${timed} of ${given.length} contacts give a time`,
      fix: "give every contact a time, or none",
    }, context.offset);
  }

  // Times from skill: typing's interval with its variability.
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
  const value: readonly IAutoMovieMotionHumanManipulate.IPress[] = given.map(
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
  return { ...contacts, value };
}
