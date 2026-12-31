import type { IAutoMoviePartSpace } from "@automovie/interface";

import { expandPartSpaceRepeat } from "../part-model/expandPartSpaceRepeat";
import { partSpaceRepeatCount } from "../part-model/partSpaceRepeatCount";

/** Resolve a literal key to its station among the admitted members of this repeat. */
export function prepareRepeatMember(repeat: IAutoMoviePartSpace.IChildRepeat): (key: string) => number | undefined {
  if (repeat.keys !== undefined) {
    const members: Map<string, number> = new Map();
    for (const [index, key] of expandPartSpaceRepeat(repeat, []).keys.entries()) members.set(key, index);
    return (key) => members.get(key);
  }
  const count: number = partSpaceRepeatCount(repeat);
  const prefix: string = repeat.keyPrefix ?? "";
  return (key) => {
    if (!key.startsWith(prefix)) return undefined;
    const suffix: string = key.slice(prefix.length);
    const ordinal: number = Number(suffix);
    return Number.isSafeInteger(ordinal) && ordinal >= 0 && ordinal < count && String(ordinal) === suffix
      ? ordinal : undefined;
  };
}
