import type {
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { IHumanSelection } from "./IHumanSelection";
import { selectHumanSide } from "./selectHumanSide";

export function selectHumanPart(
  part: IHumanAction.Part,
  state: IHumanSelection,
): IAutoMovieResult<IHumanAction.Part | undefined, Registry.IRelative<string>, null> {
  const path: string[] = [];
  let current: IHumanAction.Part | undefined = part;
  while (current) {
    if (current.type === "sided") {
      const result: ReturnType<typeof selectHumanSide> = selectHumanSide(
        current.by,
        state,
        [...path, "by"],
      );
      if (!result.success) return result;
      path.push(result.value);
      current = current[result.value];
    } else if (current.type === "holdsProp") {
      const prop: string = current.prop;
      const side: "left" | "right" = current.side;
      let staged = false;
      for (let i = 0; i < state.props.length; ++i)
        if (state.props[i]!.id === prop) {
        staged = true;
        break; }
      if (!staged)
        return motionFailure("motion.selection", "participant", prop, "a staged prop",
          "The grip condition names an absent prop.", [...path, "prop"]);
      const branch: "operation" | "otherwise" = state.hands(state.performer)[side].has(
        prop,
      )
        ? "operation"
        : "otherwise";
      path.push(branch);
      current = current[branch];
    } else if (current.type === "freeHand") {
      const hands: ReturnType<IHumanSelection["hands"]> = state.hands(
        state.performer,
      );
      if (hands[current.side].size || hands.bearing.has(current.side))
        return { success: true, value: undefined };
      path.push("operation");
      current = current.operation;
    } else break;
  }
  return { success: true, value: current };
}
