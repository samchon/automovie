import type { IArchetypePromise } from "../IArchetypePromise";

/** A joint reads back the value a case's state sets it to. */
export function wornReachPromise(
  joint: string,
  value: number,
): IArchetypePromise {
  return {
    name: `${joint} reads ${value}`,
    read: { type: "travel", joint },
    equals: value,
    within: 1e-9,
  };
}
