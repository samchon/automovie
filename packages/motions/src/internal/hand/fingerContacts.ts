import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHandSites,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { fingerSites } from "../hand-kinematics/fingerSites";
import { SIDES } from "../reference-frames/SIDES";
import type { IContactPress } from "./IContactPress";
import type { IStraightDigit } from "./IStraightDigit";
import { TIPS } from "./TIPS";
import { pressWristReader } from "./pressWristReader";
import { straightDigits } from "./straightDigits";

/**
 * The digit of each contact, finger by finger and hand by hand, with the hand
 * turned once for its first site.
 */
export function fingerContacts(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanHandSites,
): readonly IAutoMovieMotionHumanHand.IAssignment[] {
  if (props.contacts.length === 0) return [];
  const hover: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "press.hover",
  }).value;
  const travel: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "press.travel",
  }).value;
  const presses: readonly IContactPress[] = props.contacts.map(
    (
      contact: IAutoMovieMotionHumanHand.ISiteContact,
      note: number,
    ): IContactPress => {
      const frame: IAutoMovieRigidTransform =
        AutoMovieMotionHumanFrame.prepareAt(context, {
          target: contact.target,
        })(0);
      return {
        note,
        side: contact.side ?? props.side ?? "right",
        point: frame.position,
        normal: AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
          x: 0,
          y: 1,
          z: 0,
        }),
        travel: contact.travel ?? travel,
        ...(contact.digit === undefined ? {} : { digit: contact.digit }),
      };
    },
  );
  const assigned: IAutoMovieMotionHumanHand.IAssignment[] = [];
  for (const side of SIDES) {
    const hand: readonly IContactPress[] = presses.filter(
      (press: IContactPress): boolean => press.side === side,
    );
    const first: IContactPress | undefined = hand[0];
    if (first === undefined) continue;
    const rotation: IAutoMovieQuaternion = AutoMovieMotionHumanHand.pressFacing(
      {
        side,
        from: context.entry.posture.root,
        point: first.point,
        normal: first.normal,
      },
    );
    const straight: readonly IStraightDigit[] = straightDigits(
      context.body,
      side,
      rotation,
    );
    const free: readonly IAutoMovieMotionHumanHand.DigitSurface[] = TIPS.filter(
      (tip: IAutoMovieMotionHumanHand.DigitSurface): boolean =>
        straight.some(({ digit }: IStraightDigit): boolean => digit === tip),
    );
    if (
      free.length === 0 &&
      hand.some(({ digit }: IContactPress): boolean => digit === undefined)
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "digit",
        value: side,
        reason: `the ${side} hand has no fingertip that can press a site`,
        fix: "choose a hand with a fingertip",
      });
    const digits: readonly IAutoMovieMotionHumanHand.DigitSurface[] =
      fingerSites(hand, free, pressWristReader(straight, { side, hover }));
    for (const [i, { note }] of hand.entries())
      assigned[note] = { note, side, digit: digits[i]! };
  }
  return assigned;
}
