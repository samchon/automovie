import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanInput,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { exchangeSide } from "../human-mirror/exchangeSide";
import { reflectValue } from "../human-mirror/reflectValue";
import { motionFailure } from "../motion/motionFailure";
import type { IHumanSelection } from "./IHumanSelection";
import { humanAgainst } from "./humanAgainst";
import { selectHumanSide } from "./selectHumanSide";

/**
 * Choose the inputs an action is entered with.
 *
 * Mirroring an outer binding mirrors its branches, so a side rule is read in
 * its image: the hand the image acts with chooses the branch declared for the
 * other one. The result says `mirror` when it is still to be reflected, and two
 * mirrors cancel.
 */
export function selectHumanBinding(
  binding: Context.IData<IAutoMovieMotionHumanInput["binding"]>,
  state: IHumanSelection,
): IAutoMovieResult<Context.IData<IAutoMovieMotionHumanInput["binding"]>, Registry.IRelative<string>, null> {
  const path: string[] = [];
  let mirrored: boolean = false;
  while (binding) {
    if (binding.mirror) mirrored = !mirrored;
    if (binding.sided) {
      const { by } = binding.sided;
      const side: ReturnType<typeof selectHumanSide> = selectHumanSide(
        mirrored
          ? reflectValue(by, { performer: state.performer, row: {}, local: false }) as typeof by
          : by,
        state,
        [...path, "sided", "by"],
      );
      if (!side.success) return side;
      const branch: "left" | "right" = mirrored
        ? exchangeSide(side.value) as "left" | "right"
        : side.value;
      path.push("sided", branch);
      binding = binding.sided[branch];
    } else if (binding.against) {
      const match: ReturnType<typeof humanAgainst> = humanAgainst(
        binding.against.when,
        state,
        [...path, "against", "when"],
      );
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
        binding = ordinary;
        break;
      }
      path.push("instead", "play");
      binding = binding.instead.play;
    } else break;
  }
  if (!binding || !!binding.mirror === mirrored)
    return { success: true, value: binding };
  const { mirror: _, ...stated } = binding;
  return {
    success: true,
    value: mirrored ? { ...stated, mirror: true } : stated,
  };
}
