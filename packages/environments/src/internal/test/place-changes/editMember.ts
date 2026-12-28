import { nameOf } from "./nameOf";
import { rewriteData } from "./rewriteData";

/**
 * Exchange the one member of a list that has the name, or leave it out by `null`. A name
 * that no list or more than one has is a fault of the test.
 */
export function editMember<T>(
  value: T,
  name: string,
  edit: (member: Readonly<Record<string, unknown>>) => object | null,
): T {
  let met: number = 0;
  const edited: T = rewriteData(value, (node) =>
    Array.isArray(node)
      ? node.flatMap((member) => {
          if (nameOf(member) !== name) return [member];
          ++met;
          return edit(member) ?? [];
        })
      : node,
  );
  if (met !== 1) throw new RangeError(`${met} members are named "${name}".`);
  return edited;
}
