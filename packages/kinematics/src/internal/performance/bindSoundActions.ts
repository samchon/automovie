import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { custodyProps } from "../human-custody/custodyProps";
import { joinedActions } from "../human-goals/joinedActions";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import { bindKinematicReader } from "./bindKinematicReader";
import { refusedAction } from "./refusedAction";

/**
 * Bind every action that the laws accept, and state why each other one is left out.
 *
 * What a law has bound for an action stays in the laws after it, so a pass in
 * which one refuses is thrown away. The next pass binds the remaining actions
 * from the entered state, as if the refused one, and the other side of what it
 * does with a partner, had never been asked for. The performer keeps the motion
 * that needs no binding.
 *
 * @returns The reader of the accepted actions with the errors of the others, or
 *   a failure where no single action is at fault.
 */
export function bindSoundActions(
  snapshot: IPerformanceSnapshot,
  demand: Reader.IRequest,
  binding: Omit<Parameters<typeof bindKinematicReader>[2], "visit">,
): IAutoMovieResult<bindSoundActions.IOutput, IAutoMovieCompilerFinding, null> {
  const errors: IAutoMovieCompilerFinding[] = [];
  const refused: IHumanAction[] = [];
  const { timing } = snapshot;
  let bound = snapshot;
  let pending = binding.pending;
  for (;;) {
    let visited: Reader.IAction | undefined;
    const result = bindKinematicReader(bound, demand, {
      ...binding,
      pending,
      visit(row) {
        visited = row;
      },
    });
    if (result.success)
      return { success: true, value: { reader: result.value, snapshot: bound, pending, errors } };
    const humans = bound.timing.humans ?? [];
    const action = refusedAction(humans, visited, result.errors);
    if (!action) return { ...result, errors: [...errors, ...result.errors] };
    errors.push(...explain(action, refused, result.errors));
    const left = new Set([action, ...joinedActions(action, humans)]);
    refused.push(...left);
    bound =
      { ...snapshot, timing: { ...timing, humans: humans.filter((item) => !left.has(item)) } };
    const parts = new Set([...left].flatMap((item) => [...item.parts]));
    pending = new Set([...pending].filter((part) => !parts.has(part)));
  }
}

export namespace bindSoundActions {
  export interface IOutput {
    readonly reader: Reader;
    /** The performance without the refused actions. */
    readonly snapshot: IPerformanceSnapshot;
    readonly pending: ReadonlySet<IHumanAction.Part>;
    readonly errors: readonly IAutoMovieCompilerFinding[];
  }
}

/** Name the refused action where its errors do not, and the earlier refused one that would have moved its prop. */
function explain(
  { row, parts }: IHumanAction,
  refused: readonly IHumanAction[],
  errors: readonly IAutoMovieCompilerFinding[],
): readonly IAutoMovieCompilerFinding[] {
  const props = new Set(custodyProps(parts));
  const causes = refused.flatMap((other) => other.row.entry > row.entry ? []
    : custodyProps(other.parts).filter((prop) => props.has(prop)).map((prop) =>
      `The refused action "${other.row.action}" of ${other.row.performer} leaves "${prop}" where it was.`));
  return errors.map((error) => {
    const owner = error.segments.includes(row.action)
      ? []
      : [`Action "${row.action}" of ${row.performer} is refused.`];
    return owner.length || causes.length
      ? { ...error, reason: [...owner, error.reason, ...causes].join(" ") }
      : error;
  });
}
