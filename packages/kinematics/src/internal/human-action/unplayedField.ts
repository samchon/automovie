import type { IHumanAction } from "./IHumanAction";

/**
 * Path of the first declared field of a part that no law plays yet, or
 * undefined. Left out in silence it would read as played. An entry goes with
 * the law that reads its field.
 */
export function unplayedField(part: IHumanAction.Part): readonly (string | number)[] | undefined {
  if (part.type === "support") {
    for (const [index, contact] of part.props.contacts?.entries() ?? [])
      if (contact.travel) return ["contacts", index, "travel"];
    return undefined;
  }
  if (part.type === "strike") return part.props.support ? ["support"] : undefined;
  return part.type === "travel" && part.props.between ? ["between"] : undefined;
}
