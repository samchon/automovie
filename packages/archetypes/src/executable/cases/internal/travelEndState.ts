import type { IArchetypeCase } from "../IArchetypeCase";

/** Puts one joint at the positive or the reverse end of its travel. */
export function travelEndState(
  joint: string,
  end: "travel" | "reverse" = "travel",
): NonNullable<IArchetypeCase.IBase["state"]> {
  return (model) => {
    const found = model.affordances.find(({ id }) => id === joint)!;
    return {
      [joint]: end === "travel" ? found.travel! : -found.reverse!,
    };
  };
}
