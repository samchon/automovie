import type { IAutoMoviePartSpace } from "@automovie/interface";

import { bindPartSpaceQuantities } from "../part-model/bindPartSpaceQuantities";
import { prepareRepeatMember } from "./prepareRepeatMember";

/**
 * Resolve generated counts in the enclosing draw of the requested occurrence.
 * Keep authored children for locations. Binding can synthesize a byKey space
 * where the declaration only supplied quantities for the template.
 */
export function prepareRepeatSelection(root: IAutoMoviePartSpace) {
  type Repeat = IAutoMoviePartSpace.IChildRepeat;
  let bound: IAutoMoviePartSpace | undefined;
  const members = new Map<Repeat, ReturnType<typeof prepareRepeatMember>>();
  return { at, ordinal };

  function at(repeat: Repeat, path: readonly string[], index: number): Repeat {
    if (repeat.keys !== undefined || typeof repeat.count === "number" ||
        (repeat.count === undefined && (!repeat.span ||
          (typeof repeat.span.length === "number" && typeof repeat.span.spacing === "number")))) return repeat;
    bound ??= bindPartSpaceQuantities(root).space;
    let space: IAutoMoviePartSpace = bound;
    for (let i = 0; i <= index; ++i) {
      const child: IAutoMoviePartSpace.IChild | undefined = space.children?.find(({ name }) => name === path[i]);
      if (!child) break;
      if (i === index) return child.repeat ?? repeat;
      space = child.space;
      if (!child.repeat) continue;
      const key = path[++i]!;
      const overrides = child.repeat.byKey;
      if (overrides && Object.hasOwn(overrides, key)) space = overrides[key]?.space ?? space;
    }
    return repeat;
  }

  function ordinal(repeat: Repeat, path: readonly string[], index: number, key: string): number | undefined {
    const selected = at(repeat, path, index);
    let member = members.get(selected);
    if (!member) members.set(selected, member = prepareRepeatMember(selected));
    return member(key);
  }
}
