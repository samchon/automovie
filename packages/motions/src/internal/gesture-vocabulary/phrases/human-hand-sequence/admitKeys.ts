import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import type { prepareHumanBeneath } from "../../../reference-frames/prepareHumanBeneath";
import { prepareHumanFrame } from "../../../reference-frames/prepareHumanFrame";
import type { IDigit } from "./IDigit";
import type { IKey } from "./IKey";
import type { ISequenceDigit } from "./ISequenceDigit";
import { sequenceRefusal } from "./sequenceRefusal";

/** Bind key times and target readers and refuse ambiguous input before fitting. */
export function admitKeys<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanHand.ISequence<Instant>,
  digits: readonly IDigit[],
  beneath: ReturnType<typeof prepareHumanBeneath>,
  start: number,
  back: number | undefined,
): IKey[] {
  const keys: IKey[] = [];
  for (const [index, key] of props.keys.entries()) {
    const time: number = props.phases.time(key.time);
    if (time < start || time > props.phases.end || time <= (keys.at(-1)?.time ?? -Infinity))
      throw sequenceRefusal(`keys[${index}].time`, key.time, "digit keys must increase within the sequence", "order the keys after start and within the phases");
    const given: ISequenceDigit[] = [];
    for (const [slot, authored] of key.digits.entries()) {
      const axis: string = `keys[${index}].digits[${slot}]`;
      const name: string = authored.type === "pose"
        ? authored.digit
        : authored.digit.slice(0, -3);
      const digit: IDigit | undefined = digits.find(
        (item: IDigit): boolean => item.name === name,
      );
      if (digit === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "participant", axis, value: authored.digit,
          reason: `the ${props.side} hand lacks the complete ${name} chain`,
          fix: "name a digit the body has",
        });
      if (given.some((item: ISequenceDigit): boolean => item.digit === digit))
        throw sequenceRefusal(axis, name, "the key states the same digit twice", "state each digit once at the key");
      if (authored.type === "contact" && authored.freedom !== undefined && authored.freedom.type !== "fixed")
        throw sequenceRefusal(`${axis}.freedom`, authored.freedom.type, "digit fitting requires a fixed point and normal", "name a fixed contact");
      given.push({
        digit, authored, axis,
        ...(authored.type === "contact"
          ? { at: prepareHumanFrame(context, authored.target)(beneath).at }
          : {}),
      });
    }
    keys.push({
      time,
      stop: key.stop ?? false,
      digits: given,
      ...(key.event === undefined ? {} : { event: key.event }),
    });
  }
  if (back !== undefined && (back <= keys.at(-1)!.time || back > props.phases.end))
    throw sequenceRefusal("back", back, "the return must follow the last key within the phases", "move back after the last key");
  return keys;
}
