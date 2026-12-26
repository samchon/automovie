import type { IRequirement } from "./IRequirement";

/**
 * Prepare to name what requirements ask, whatever stands before them and at whatever seconds.
 *
 * What asks for the same twice, such as a lock that holds twice, is told apart by its order. A limit and a
 * statement never share a name, so each kind can be named by itself.
 */
export function nameRequirements(): (
  one: Pick<IRequirement, "of" | "statement" | "target" | "part">,
) => string {
  const named: Map<string, number> = new Map();
  return ({ of, statement, target, part }) => {
    const own: string = of.type === "limit"
      ? `${of.body}/${of.part}/${of.field}`
      : `${statement}/${target ?? ""}/${part ?? ""}`;
    const count: number = named.get(own) ?? 0;
    named.set(own, count + 1);
    return count === 0 ? own : `${own}#${count}`;
  };
}
