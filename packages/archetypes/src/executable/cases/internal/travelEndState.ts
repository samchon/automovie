import type { IArchetypeCase } from "../IArchetypeCase";
import { jointEnd } from "./jointEnd";

/**
 * Puts one joint, or several at once, at the positive or the reverse end of its
 * travel.
 */
export function travelEndState(
  joints: string | Readonly<Record<string, "travel" | "reverse">>,
  end: "travel" | "reverse" = "travel",
): NonNullable<IArchetypeCase.IBase["state"]> {
  const ends = typeof joints === "string" ? { [joints]: end } : joints;
  return (reader) =>
    Object.fromEntries(
      Object.entries(ends).map(([joint, side]) => [joint, jointEnd(reader, joint, side)]),
    );
}
