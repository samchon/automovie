import type { IArchetypePromise } from "../IArchetypePromise";

/** A joint reaches the value a case sets it to. */
export function reachesPromise(
  joint: string,
  value: number,
): IArchetypePromise {
  return {
    name: `${joint} reaches ${value}`,
    read: { type: "travel", joint },
    equals: value,
    within: 1e-9,
  };
}
