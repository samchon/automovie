import type { IEnclosed } from "../motion-measuring/IEnclosed";
import type { IMeasurePredicate } from "../motion-measuring/IMeasurePredicate";
import type { IPredicateLeaf } from "../motion-measuring/IPredicateLeaf";
import { mixMisses } from "./mixMisses";

/** By how much a predicate is missed, from the misses of its leaves by the rule of {@link mixMisses}. */
export function combineMisses(
  predicate: IMeasurePredicate,
  read: (leaf: IPredicateLeaf) => IEnclosed,
): IEnclosed {
  if (!("of" in predicate)) return read(predicate);
  const stack: {
    readonly type: "all" | "any";
    readonly children: readonly IMeasurePredicate[];
    index: number;
    readonly values: IEnclosed[];
  }[] = [{ type: predicate.type, children: predicate.of, index: 0, values: [] }];
  let result: IEnclosed | undefined;
  while (stack.length > 0) {
    const top = stack[stack.length - 1]!;
    if (top.index < top.children.length) {
      const child: IMeasurePredicate = top.children[top.index++]!;
      if ("of" in child)
        stack.push({ type: child.type, children: child.of, index: 0, values: [] });
      else
        top.values.push(read(child));
    } else {
      stack.pop();
      const combined: IEnclosed = mixMisses(top.type, top.values);
      if (stack.length === 0) result = combined;
      else stack[stack.length - 1]!.values.push(combined);
    }
  }
  return result!;
}
