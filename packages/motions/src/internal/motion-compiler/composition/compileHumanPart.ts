import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPart,
  IAutoMovieMotionHumanPartHandSequence,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareEnteredBase } from "../../entry-support/prepareEnteredBase";
import { prepareHumanHandSequence } from "../../gesture-vocabulary/phrases/prepareHumanHandSequence";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { prepareHumanSlotClaim } from "../../human-slot/prepareHumanSlotClaim";
import { extendHumanAuthoringContext } from "../../part-composition/extendHumanAuthoringContext";
import { prepareHumanRepeatedStroke } from "../../repeat-placement/prepareHumanRepeatedStroke";
import type { IHumanPartBinding } from "./IHumanPartBinding";
import { admitsHumanSlots } from "./admitsHumanSlots";
import { compileMotionEntry } from "./compileMotionEntry";
import { compileMotionFoundation } from "./compileMotionFoundation";
import { prepareEnteredStandingBase } from "./prepareEnteredStandingBase";
import { prepareHumanOperand } from "./prepareHumanOperand";
import { projectHumanPart } from "./projectHumanPart";
import { readHumanPreparedPart } from "./readHumanPreparedPart";

/** Bind an admitted part to its native preparation or an earlier outcome by identity. */
export function compileHumanPart<Instant extends string>(
  part: IAutoMovieMotionHumanPart<Instant>,
  supportedBase: boolean = false,
): (
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  binding: IHumanPartBinding<Instant> | undefined,
  base: IAutoMovieMotionHumanAuthoring.IPartOutcome | undefined,
  parts: readonly (IAutoMovieMotionHumanAuthoring.IPartOutcome | undefined)[],
) => IAutoMovieMotionHumanAuthoring.IPartOutcome | undefined {
  type Context = IAutoMovieMotionHumanActionContext;
  type Clock = IAutoMovieMotionHumanPhases<Instant>;
  type Binding = IHumanPartBinding<Instant> | undefined;
  type Outcome = IAutoMovieMotionHumanAuthoring.IPartOutcome;
  type Slot = Outcome | undefined;
  switch (part.type) {
    case "lie":
      return compileMotionFoundation("lie");
    case "enteredStanding":
      return (context: Context, phases: Clock): Outcome =>
        prepareEnteredStandingBase(context, { ...part.props, phases });
    case "entered":
      if (part.bindEnds)
        return (context: Context, phases: Clock, binding: Binding): Outcome => {
        const base: ReturnType<typeof prepareEnteredBase> = prepareEnteredBase(
          context,
          { ...part.props, phases },
        );
        const ends: IHumanPartBinding<Instant>["ends"] = binding?.ends;
        return ends === undefined
          ? refuseHumanMotion(
              {
                kind: "parameter",
                axis: "ends",
                value: undefined,
                reason: "the entry requires an admitted terminal posture",
                fix: "supply the previously admitted base in the binding",
              },
              context.offset,
            )
          : { ...base, ends };
      };
      return compileMotionEntry(part.props);
    case "add":
      return (context: Context, phases: Clock): Outcome =>
        prepareHumanOperand(context, phases, "add", part, 0);
    case "of":
      return (context: Context, phases: Clock): Outcome =>
        prepareHumanRepeatedStroke(context, { ...part.props, phases });
    case "handSequence":
      return (context: Context, phases: Clock): Outcome =>
        prepareHumanHandSequence(context, { ...part.props, phases });
    case "input": {
      const { operation, index, over, requires, skipEmpty, context: receiver } = part;
      if (
        over === undefined &&
        receiver === undefined &&
        !skipEmpty &&
        requires === undefined
      )
        return (context: Context, phases: Clock, binding: Binding): Outcome =>
          prepareHumanOperand(
            context, phases, operation, binding?.operands?.[index], index, undefined, supportedBase,
          );
      // An explicit empty list still requests a fresh layer. Only the last
      // guard can consume a successful value before the receiver is bound.
      const eager: boolean = !skipEmpty && receiver === undefined;
      const extend: boolean = operation !== "gestureBind" &&
        operation !== "gripOn";
      return (
        context: Context,
        phases: Clock,
        binding: Binding,
        base: Slot,
        parts: readonly Slot[],
      ): Slot => {
        type Success = Extract<IAutoMovieMotionHumanAuthoring.IPartOutcome, { success: true }>;
        if (requires !== undefined && !admitsHumanSlots(requires, base, parts))
          return undefined;
        let pending: [number, Success][] | undefined;
        let beneath: IAutoMovieMotionHumanPreparedPart[] | undefined;
        if (over !== undefined) {
          beneath = [];
          for (let i: number = 0; i < over.length; ++i) {
            const slot: number = over[i]!;
            const outcome: Slot = slot === 0 ? base : parts[slot - 1];
            if (outcome === undefined) return undefined;
            if ("success" in outcome) {
              if (!outcome.success) return undefined;
              // A later guard may refuse. A successful suffix can still
              // carry a live value that no other operation will consume.
              if (eager && pending === undefined && i + 1 === over.length)
                beneath[i] = outcome.value;
              else (pending ??= []).push([i, outcome]);
            } else beneath[i] = outcome;
          }
        }
        type Sequence = IAutoMovieMotionHumanPartHandSequence<Instant>["props"];
        let sequence: Sequence | undefined;
        let keys: Sequence["keys"] | undefined;
        if (skipEmpty) {
          const input: IAutoMovieMotionHumanOperand<Instant> | undefined = binding?.operands?.[index];
          if (input === undefined)
            return prepareHumanOperand(context, phases, operation, input, index);
          const { type } = input;
          if (type !== "handSequence")
            return refuseHumanMotion({
              kind: "parameter",
              axis: `operands[${index}]`,
              value: type,
              reason: "the binding does not supply the requested operation",
              fix: "supply a handSequence operand at this index",
            }, context.offset);
          sequence = input.props;
          keys = sequence.keys;
          if (keys.length === 0) return undefined;
        }
        if (receiver !== undefined) {
          const selected: IAutoMovieMotionHumanActionContext | undefined = binding?.contexts?.[receiver];
          if (selected === undefined)
            return refuseHumanMotion({
              kind: "parameter",
              axis: `contexts[${receiver}]`,
              value: receiver,
              reason: "the binding supplies no action context at this index",
              fix: "supply the requested action context in the binding",
            }, context.offset);
          context = selected;
        }
        if (beneath !== undefined) {
          if (pending !== undefined)
            for (const [i, outcome] of pending) beneath[i] = outcome.value;
          if (extend) context = extendHumanAuthoringContext(context, beneath);
        }
        if (sequence !== undefined) {
          const { side, prop, start, back }: Sequence = sequence;
          return prepareHumanHandSequence(context, {
            phases,
            side,
            prop,
            start,
            back,
            keys: keys!,
          });
        }
        return prepareHumanOperand(
          context,
          phases,
          operation,
          binding?.operands?.[index],
          index,
          undefined,
          supportedBase,
          beneath,
        );
      };
    }
    case "claim":
      return (context: Context, phases: Clock): Outcome =>
        prepareHumanSlotClaim(context, { ...part.props, phases });
    case "prepared":
      return (
        context: Context,
        _phases: Clock,
        binding: Binding,
        base: Slot,
        parts: readonly Slot[],
      ): Slot =>
        part.requires !== undefined && !admitsHumanSlots(part.requires, base, parts)
          ? undefined
          : readHumanPreparedPart(context, binding, part.index);
    case "slot":
      return (
        _context: Context,
        _phases: Clock,
        _binding: Binding,
        base: Slot,
        parts: readonly Slot[],
      ): Slot => {
        if (
          part.requires !== undefined &&
          !admitsHumanSlots(part.requires, base, parts)
        )
          return undefined;
        const outcome: Slot = part.slot === 0 ? base : parts[part.slot - 1];
        return outcome === undefined
          ? undefined
          : projectHumanPart(part, outcome);
      };
  }
}
