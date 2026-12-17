import type { IArchetypePromise } from "../IArchetypePromise";

/**
 * Every part whose id starts with `prefix` stands on the floor: its lowest
 * point is at `y = 0`, so none floats and none sinks.
 */
export function standsOnFloor(prefix: string): IArchetypePromise {
  return {
    name: `a part "${prefix}…" stands on the floor`,
    each: prefix,
    read: {
      type: "distance",
      from: { at: { y: 0 } },
      to: { parts: ["$"], align: { y: "min" } },
      along: "y",
    },
    equals: 0,
    within: 1e-9,
  };
}
