import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartInputs,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { extendHumanAuthoringContext } from "../../part-composition/extendHumanAuthoringContext";
import type { HumanSlot } from "./HumanSlot";
import { admitsHumanSlots } from "./admitsHumanSlots";
import { findHumanChainedTakeoff } from "./findHumanChainedTakeoff";
import { prepareHumanGroupContext } from "./prepareHumanGroupContext";
import { prepareHumanOperand } from "./prepareHumanOperand";
import { readHumanLayers } from "./readHumanLayers";

/**
 * Prepare every operation an occurrence supplies for one place, in order.
 * A refused layer beneath suppresses the whole place without reading it.
 *
 * In a chained group each operation also lies over the ones before it, and
 * none is prepared after one refuses. A flight there leaves with the release
 * of the takeoff it follows (`findHumanChainedTakeoff`), read in the context
 * that takeoff was prepared in.
 *
 * @param operands Read the bound operands, for a flight that leaves from one.
 * @param slotTakeoff The operand index of the takeoff a slot holds, if any.
 */
export function prepareHumanInputs<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  part: IAutoMovieMotionHumanPartInputs,
  inputs: readonly IAutoMovieMotionHumanOperand<Instant>[] | undefined,
  base: IAutoMovieMotionHumanAuthoring.IPartOutcome,
  prior: readonly HumanSlot[],
  operands?: () => readonly IAutoMovieMotionHumanOperand<Instant>[] | undefined,
  slotTakeoff?: (slot: number) => number | undefined,
): readonly IAutoMovieMotionHumanAuthoring.IPartOutcome[] | undefined {
  if (part.over !== undefined && !admitsHumanSlots(part.over, base, prior))
    return undefined;
  if (inputs === undefined)
    return [
      refuseHumanMotion(
        {
          kind: "parameter",
          axis: `groups[${part.index}]`,
          value: part.index,
          reason: "the binding supplies no group at this index",
          fix: "supply the group, empty when the occurrence adds no operation",
        },
        context.offset,
      ),
    ];
  if (inputs.length === 0) return [];
  const layered: IAutoMovieMotionHumanActionContext =
    part.over === undefined
      ? context
      : prepareHumanGroupContext(context, base, prior, part.over);
  if (part.chained !== true)
    return inputs.map(
      (
        operand: IAutoMovieMotionHumanOperand<Instant>,
        i: number,
      ): IAutoMovieMotionHumanAuthoring.IPartOutcome =>
        prepareHumanOperand(
          layered,
          phases,
          operand.type,
          operand,
          i,
          part.index,
        ),
    );
  const outcomes: IAutoMovieMotionHumanAuthoring.IPartOutcome[] = [];
  const contexts: IAutoMovieMotionHumanActionContext[] = [];
  let current: IAutoMovieMotionHumanActionContext = layered;
  for (const [i, operand] of inputs.entries()) {
    contexts.push(current);
    const outcome: IAutoMovieMotionHumanAuthoring.IPartOutcome = prepareHumanOperand(
      current,
      phases,
      operand.type,
      operand,
      i,
      part.index,
      undefined,
      operand.type === "flight" ? takeoff(i) : undefined,
    );
    outcomes.push(outcome);
    if ("success" in outcome && !outcome.success) break;
    current = extendHumanAuthoringContext(current, readHumanLayers([outcome]));
  }
  return outcomes;

  /** The takeoff the flight at `at` leaves from, with the context it saw. */
  function takeoff(at: number): Parameters<typeof prepareHumanOperand<Instant>>[7] {
    const found: findHumanChainedTakeoff.Found | undefined = findHumanChainedTakeoff(
      inputs!,
      at,
      part.over,
      slotTakeoff ?? ((): undefined => undefined),
    );
    if (found === undefined) return undefined;
    const held: IAutoMovieMotionHumanOperand<Instant> | undefined =
      found.type === "group" ? inputs![found.index] : operands?.()?.[found.index];
    if (held?.type !== "flightTakeoff") return undefined;
    return {
      props: held.props,
      context: found.type === "group" ? contexts[found.index]! : context,
    };
  }
}
