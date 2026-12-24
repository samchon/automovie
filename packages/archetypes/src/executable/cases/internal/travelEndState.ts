import type { IArchetypeCase } from "../IArchetypeCase";

/**
 * Puts one joint, or several at once, at the positive or the reverse end of its
 * travel.
 */
export function travelEndState(
  joints: string | Readonly<Record<string, "travel" | "reverse">>,
  end: "travel" | "reverse" = "travel",
): NonNullable<IArchetypeCase.IBase["state"]> {
  const ends = typeof joints === "string" ? { [joints]: end } : joints;
  return (model) =>
    Object.fromEntries(
      Object.entries(ends).map(([joint, side]) => {
        const found = model.affordances.find(({ id }) => id === joint)!;
        return [joint, side === "travel" ? found.travel! : -found.reverse!];
      }),
    );
}
