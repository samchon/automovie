import type { IAutoMovieStagingStatement } from "@automovie/interface";

import type { IReading } from "./IReading";
import { memberLists } from "./memberLists";

/**
 * Number the goals, ways and lists of keys in the order of the text, by their place in it.
 *
 * What no choice takes counts too, so a rank never depends on what was taken.
 */
export function rankOrdinals(
  statements: readonly IAutoMovieStagingStatement[],
  debit?: IReading["debit"],
): ReadonlyMap<string, number> {
  const ordinals: Map<string, number> = new Map<string, number>();
  walk(statements, "statements");
  return ordinals;

  function walk(
    inner: readonly IAutoMovieStagingStatement[],
    place: string,
  ): void {
    inner.forEach((node: IAutoMovieStagingStatement, index: number): void => {
      debit?.("operations");
      const own: string = `${place}.${index}`;
      if (node.type === "goal" || node.type === "path" || node.type === "keys")
        ordinals.set(own, ordinals.size);
      if (node.type === "group") walk(node.statements, `${own}.statements`);
      if (node.type === "cycle")
        node.members.forEach((
        member,
        number: number,
      ): void => memberLists(member).forEach(({ field, statements: held }): void =>
        walk(held, `${own}.members.${number}.${field}`)));
      if (node.type === "choice")
        node.groups.forEach((
        group,
        number: number,
      ): void => walk(group.statements, `${own}.groups.${number}.statements`));
    });
  }
}
