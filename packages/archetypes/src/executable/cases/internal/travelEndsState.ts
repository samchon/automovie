import type { IArchetypeCase } from "../IArchetypeCase";

/** Puts several joints at once, each at the stated end of its travel. */
export function travelEndsState(
  ends: Readonly<Record<string, "travel" | "reverse">>,
): NonNullable<IArchetypeCase.IBase["state"]> {
  return (model) =>
    Object.fromEntries(
      Object.entries(ends).map(([joint, end]) => {
        const found = model.affordances.find(({ id }) => id === joint)!;
        return [joint, end === "travel" ? found.travel! : -found.reverse!];
      }),
    );
}
