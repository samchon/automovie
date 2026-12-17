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
import type { HumanSlot } from "./HumanSlot";
import type { IHumanPartBinding } from "./IHumanPartBinding";
import { admitsHumanSlots } from "./admitsHumanSlots";
import { compileMotionEntry } from "./compileMotionEntry";
import { compileMotionFoundation } from "./compileMotionFoundation";
import { prepareEnteredStandingBase } from "./prepareEnteredStandingBase";
import { prepareHumanOperand } from "./prepareHumanOperand";
import { projectHumanPart } from "./projectHumanPart";
import { readHumanLayers } from "./readHumanLayers";
import { readHumanPreparedPart } from "./readHumanPreparedPart";
import { selectHumanSlots } from "./selectHumanSlots";

/** Bind an admitted part to its native preparation or an earlier outcome by identity. */
export function compileHumanPart<Instant extends string>(
  part: IAutoMovieMotionHumanPart<Instant>,
  supportedBase: boolean = false,
): (
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  binding: IHumanPartBinding<Instant> | undefined,
  base: IAutoMovieMotionHumanAuthoring.IPartOutcome | undefined,
  parts: readonly HumanSlot[],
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
      // An explicit empty list still requests a fresh layer.
      const extend: boolean = operation !== "gestureBind" &&
        operation !== "gripOn";
      return (
        context: Context,
        phases: Clock,
        binding: Binding,
        base: Slot,
        parts: readonly HumanSlot[],
      ): Slot => {
        if (requires !== undefined && !admitsHumanSlots(requires, base, parts))
          return undefined;
        const selected: ReturnType<typeof selectHumanSlots> =
          over === undefined ? undefined : selectHumanSlots(over, base, parts);
        if (over !== undefined && selected === undefined) return undefined;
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
          const received: IAutoMovieMotionHumanActionContext | undefined = binding?.contexts?.[receiver];
          if (received === undefined)
            return refuseHumanMotion({
              kind: "parameter",
              axis: `contexts[${receiver}]`,
              value: receiver,
              reason: "the binding supplies no action context at this index",
              fix: "supply the requested action context in the binding",
            }, context.offset);
          context = received;
        }
        // Accepted values can be live, so read them after every guard.
        const beneath: IAutoMovieMotionHumanPreparedPart[] | undefined =
          selected === undefined ? undefined : readHumanLayers(selected);
        if (beneath !== undefined && extend)
          context = extendHumanAuthoringContext(context, beneath);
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
        parts: readonly HumanSlot[],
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
        parts: readonly HumanSlot[],
      ): Slot => {
        if (
          part.requires !== undefined &&
          !admitsHumanSlots(part.requires, base, parts)
        )
          return undefined;
        // Admission keeps an alias off a place that holds several parts.
        const outcome: Slot = part.slot === 0
          ? base
          : (parts[part.slot - 1] as Slot);
        return outcome === undefined
          ? undefined
          : projectHumanPart(part, outcome);
      };
  }
}
