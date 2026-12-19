import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionHumanOperand,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { extendHumanAuthoringContext } from "../../part-composition/extendHumanAuthoringContext";
import { preserveHumanSettlement } from "../../part-composition/preserveHumanSettlement";
import { decideHumanChance } from "../occurrence/decideHumanChance";
import { prepareDefaults } from "../occurrence/prepareDefaults";
import type { IHumanOccurrence } from "./IHumanOccurrence";
import { entersOneFooted } from "./entersOneFooted";
import { humanOperandPath } from "./humanOperandPath";
import { readHumanAgainst } from "./readHumanAgainst";
import { readHumanSide } from "./readHumanSide";

/**
 * Decide what an occurrence performs before its clock is read: a side rule or
 * a fact of another performer's action, then a chance picks its inputs and
 * parameters, and the defaults those
 * inputs replace hold for every length and operation after them.
 *
 * @param program The composition, whose parts name the rows that can hold a
 *   replaced default.
 * @returns The reader of one occurrence. A chance that cannot be decided
 *   refuses; a refused override is published with the rest of the action.
 */
export function prepareHumanOccurrence<Phase extends string, Alias extends string>(
  program: IAutoMovieMotionHumanComposition<Phase, Alias>,
): (
  context: IAutoMovieMotionHumanActionContext,
  binding: IAutoMovieMotionHumanBinding<Phase, Alias> | undefined,
) => IAutoMovieResult<IHumanOccurrence<Phase, Alias>, IAutoMovieMotionError, null> {
  type Instant = Phase | Alias | "start" | "end";
  const groups: number[] = [];
  const operands: number[] = [];
  for (const part of program.parts)
    if (part.type === "inputs") groups.push(part.index);
    else if (part.type === "input" && part.operation === "defaults")
      operands.push(part.index);
  return (
    context: IAutoMovieMotionHumanActionContext,
    binding: IAutoMovieMotionHumanBinding<Phase, Alias> | undefined,
  ): IAutoMovieResult<IHumanOccurrence<Phase, Alias>, IAutoMovieMotionError, null> => {
    const parts: IAutoMovieMotionHumanAuthoring.IPartOutcome[] = [];
    let path: string = "instead";
    for (;;) {
      if (binding?.sided !== undefined) {
        const sided: NonNullable<IAutoMovieMotionHumanBinding<Phase, Alias>["sided"]> =
          binding.sided;
        const side: ReturnType<typeof readHumanSide> = readHumanSide(
          context,
          sided.by,
          "sided.by",
        );
        if (!side.success) return side;
        binding = sided[side.value];
      } else if (binding?.against !== undefined) {
        const against: NonNullable<IAutoMovieMotionHumanBinding<Phase, Alias>["against"]> =
          binding.against;
        const holds: ReturnType<typeof readHumanAgainst> = readHumanAgainst(
          context,
          against.when,
          "against.when",
        );
        if (!holds.success) return holds;
        binding = holds.value ? against.then : against.otherwise;
      } else break;
    }
    if (binding?.params !== undefined)
      context = preserveHumanSettlement(context, { ...context, params: binding.params });
    for (
      let instead: IAutoMovieMotionHumanBinding["instead"] = binding?.instead;
      instead !== undefined;
    ) {
      const { when } = instead;
      const chance: ReturnType<typeof decideHumanChance> = when.type === "oneFooted"
        ? { success: true, value: { happens: entersOneFooted(context), uses: [] } }
        : decideHumanChance(context, when, `${path}.when`);
      if (!chance.success) return chance;
      if (chance.value.uses.length !== 0)
        parts.push(prepareHumanPart({ variations: chance.value.uses }));
      if (!chance.value.happens) break;
      binding = instead.play as IAutoMovieMotionHumanBinding<Phase, Alias>;
      instead = binding.instead;
      path += ".play.instead";
    }
    for (const index of operands)
      replace(binding?.operands?.[index], humanOperandPath(index, undefined));
    for (const group of groups)
      for (const [index, operand] of (binding?.groups?.[group] ?? []).entries())
        replace(operand, humanOperandPath(index, group));
    return { success: true, value: { context, binding, parts } };

    function replace(
      operand: IAutoMovieMotionHumanOperand<Instant> | undefined,
      address: string,
    ): void {
      if (operand?.type !== "defaults") return;
      const replaced: ReturnType<typeof prepareDefaults> = prepareDefaults(
        context,
        operand.props,
        address,
      );
      parts.push(replaced);
      if (replaced.success)
        context = extendHumanAuthoringContext(context, [replaced.value]);
    }
  };
}
