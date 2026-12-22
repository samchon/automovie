import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionHumanInput,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IHumanSelection } from "./IHumanSelection";
import { humanAgainst } from "./humanAgainst";
import { selectHumanSide } from "./selectHumanSide";

export function selectHumanBinding(
  binding: Context.IData<IAutoMovieMotionHumanInput["binding"]>,
  state: IHumanSelection,
): IAutoMovieResult<Context.IData<IAutoMovieMotionHumanInput["binding"]>, Registry.IRelative<string>, null> {
  const path: string[] = [];
  while (binding) {
    if (binding.sided) {
      const side: ReturnType<typeof selectHumanSide> = selectHumanSide(binding.sided.by, state, [...path, "sided", "by"]);
      if (!side.success) return side;
      path.push("sided", side.value);
      binding = binding.sided[side.value];
    } else if (binding.against) {
      const match: ReturnType<typeof humanAgainst> = humanAgainst(binding.against.when, state,
        [...path, "against", "when"]);
      if (!match.success) return match;
      const branch: "match" | "otherwise" = match.value ? "match" : "otherwise";
      path.push("against", branch);
      binding = binding.against[branch];
    } else if (binding.instead) {
      const { when } = binding.instead;
      let match: ReturnType<IHumanSelection["draw"]>;
      if (when.type === "oneFooted") {
        if (!state.oneFooted) return motionFailure("motion.selection", "service", when.type, "the entered foot contacts",
          "The footing condition needs a resolved support state.", [...path, "instead", "when"]);
        match = { success: true, value: state.oneFooted(state.performer) };
      } else match = state.draw(when, state);
      if (!match.success) return { ...match, errors: match.errors.map((error) => ({
        ...error, segments: [...path, "instead", "when", ...error.segments],
      })) };
      if (!match.value) {
        const { instead: _, ...ordinary } = binding;
        return { success: true, value: ordinary };
      }
      path.push("instead", "play");
      binding = binding.instead.play;
    } else break;
  }
  return { success: true, value: binding };
}
