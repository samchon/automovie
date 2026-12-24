import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanInput,
  IAutoMovieMotionHumanLoop,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import type { IHumanSelection } from "../human-selection/IHumanSelection";
import { selectHumanBinding } from "../human-selection/selectHumanBinding";

/** The loop of the inputs an action is entered with; undefined where it plays once. */
export function selectLoop(
  binding: Binding,
  selection: () => IHumanSelection | undefined,
): IAutoMovieResult<Context.IData<IAutoMovieMotionHumanLoop> | undefined, Registry.IRelative<string>, null> {
  // Choosing reads the entered state, so only a choice that decides about a loop is made here.
  const state: IHumanSelection | undefined = binding && declaresLoop(binding) &&
    (binding.sided || binding.against || binding.instead) ? selection() : undefined;
  if (!state) return { success: true, value: binding?.loop };
  const chosen: ReturnType<typeof selectHumanBinding> = selectHumanBinding(
    binding,
    state,
  );
  return chosen.success ? { success: true, value: chosen.value?.loop } : chosen;
}

type Binding = Context.IData<IAutoMovieMotionHumanInput["binding"]>;

function declaresLoop(
  { loop, sided, against, instead }: NonNullable<Binding>,
): boolean {
  return !!loop || [sided?.left, sided?.right, against?.match, against?.otherwise, instead?.play]
    .some((other) => other !== undefined && declaresLoop(other));
}
