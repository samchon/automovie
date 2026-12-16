import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPart,
  IAutoMovieMotionHumanPartHandSequence,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { baseLie } from "../../base/baseLie";
import { projectHumanPart } from "./projectHumanPart";
import { readHumanPreparedPart } from "./readHumanPreparedPart";
import { poseAdd } from "../../pose/poseAdd";
import { prepareEnteredBase } from "../../entry-support/prepareEnteredBase";
import { prepareHumanHandSequence } from "../../gesture-vocabulary/phrases/prepareHumanHandSequence";
import { prepareHumanRepeatedStroke } from "../../repeat-placement/prepareHumanRepeatedStroke";
import { prepareHumanSlotClaim } from "../../human-slot/prepareHumanSlotClaim";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { extendHumanAuthoringContext } from "../../part-composition/extendHumanAuthoringContext";
import { prepareHumanOperand } from "./prepareHumanOperand";
import type { IHumanPartBinding } from "./IHumanPartBinding";
import { prepareEnteredStandingBase } from "./prepareEnteredStandingBase";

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
      return (context: Context, phases: Clock): Outcome => baseLie(context, { phases });
    case "enteredStanding":
      return (context: Context, phases: Clock): Outcome =>
        prepareEnteredStandingBase(context, { ...part.props, phases });
    case "entered":
      if (part.bindEnds)
        return (context: Context, phases: Clock, binding: Binding): Outcome => {
          const base: ReturnType<typeof prepareEnteredBase> = prepareEnteredBase(context, { ...part.props, phases });
          const ends: IHumanPartBinding<Instant>["ends"] = binding?.ends;
          return ends === undefined ? refuseHumanMotion({
            kind: "parameter", axis: "ends", value: undefined,
            reason: "the entry requires an admitted terminal posture",
            fix: "supply the previously admitted base in the binding",
          }, context.offset) : { ...base, ends };
        };
      return (context: Context, phases: Clock): Outcome =>
        prepareEnteredBase(context, { ...part.props, phases });
    case "add":
      return (context: Context, phases: Clock): Outcome =>
        poseAdd(context, { ...part.props, phases });
    case "of":
      return (context: Context, phases: Clock): Outcome =>
        prepareHumanRepeatedStroke(context, { ...part.props, phases });
    case "handSequence":
      return (context: Context, phases: Clock): Outcome =>
        prepareHumanHandSequence(context, { ...part.props, phases });
    case "input":
      return (
        context: Context,
        phases: Clock,
        binding: Binding,
        base: Slot,
        parts: readonly Slot[],
      ): Slot => {
        type Success = Extract<IAutoMovieMotionHumanAuthoring.IPartOutcome, { success: true }>;
        if (part.requires !== undefined)
          for (const slot of part.requires) {
            const required: Slot = slot === 0 ? base : parts[slot - 1];
            if (required === undefined || ("success" in required && !required.success)) return undefined;
          }
        let pending: [number, Success][] | undefined;
        let beneath: IAutoMovieMotionHumanPreparedPart[] | undefined;
        if (part.over !== undefined) {
          beneath = [];
          for (const [index, slot] of part.over.entries()) {
            const outcome: Slot = slot === 0 ? base : parts[slot - 1];
            if (outcome === undefined) return undefined;
            if ("success" in outcome) {
              if (!outcome.success) return undefined;
              // A later guard may refuse. A successful suffix can still
              // carry a live value that no other operation will consume.
              if (!part.skipEmpty && part.context === undefined && pending === undefined && index + 1 === part.over.length)
                beneath[index] = outcome.value;
              else (pending ??= []).push([index, outcome]);
            } else beneath[index] = outcome;
          }
        }
        type Sequence = IAutoMovieMotionHumanPartHandSequence<Instant>["props"];
        let sequence: Sequence | undefined;
        let keys: Sequence["keys"] | undefined;
        if (part.skipEmpty) {
          const input: IAutoMovieMotionHumanOperand<Instant> | undefined = binding?.operands?.[part.index];
          if (input === undefined) return prepareHumanOperand(context, phases, part.operation, input, part.index);
          const { type } = input;
          if (type !== "handSequence")
            return refuseHumanMotion({
              kind: "parameter",
              axis: `operands[${part.index}]`,
              value: type,
              reason: "the binding does not supply the requested operation",
              fix: "supply a handSequence operand at this index",
            }, context.offset);
          sequence = input.props;
          keys = sequence.keys;
          if (keys.length === 0) return undefined;
        }
        if (part.context !== undefined) {
          const selected: IAutoMovieMotionHumanActionContext | undefined = binding?.contexts?.[part.context];
          if (selected === undefined)
            return refuseHumanMotion({
              kind: "parameter",
              axis: `contexts[${part.context}]`,
              value: part.context,
              reason: "the binding supplies no action context at this index",
              fix: "supply the requested action context in the binding",
            }, context.offset);
          context = selected;
        }
        if (beneath !== undefined) {
          if (pending !== undefined)
            for (const [index, outcome] of pending) beneath[index] = outcome.value;
          context = extendHumanAuthoringContext(context, beneath);
        }
        if (sequence !== undefined) {
          const { side, prop, start, back }: Sequence = sequence;
          return prepareHumanHandSequence(context, { phases, side, prop, start, back, keys: keys! });
        }
        return prepareHumanOperand(
          context, phases, part.operation, binding?.operands?.[part.index], part.index, undefined, supportedBase,
        );
      };
    case "claim":
      return (context: Context, phases: Clock): Outcome =>
        prepareHumanSlotClaim(context, { ...part.props, phases });
    case "prepared":
      return (context: Context, _phases: Clock, binding: Binding): Outcome =>
        readHumanPreparedPart(context, binding, part.index);
    case "slot":
      return (_context: Context, _phases: Clock, _binding: Binding, base: Slot, parts: readonly Slot[]): Slot => {
        if (part.requires !== undefined)
          for (const slot of part.requires) {
            const required: Slot = slot === 0 ? base : parts[slot - 1];
            if (required === undefined || ("success" in required && !required.success)) return undefined;
          }
        const outcome: Slot = part.slot === 0 ? base : parts[part.slot - 1];
        return outcome === undefined ? undefined : projectHumanPart(part, outcome);
      };
  }
}
