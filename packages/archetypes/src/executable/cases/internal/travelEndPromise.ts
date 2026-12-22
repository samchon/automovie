import type { IArchetypePromise } from "../IArchetypePromise";

/** A joint stands at the end of its travel that the state put it at. */
export function travelEndPromise(
  joint: string,
  end: "travel" | "reverse" = "travel",
): IArchetypePromise {
  return {
    name: `${joint} stands at its ${end} end`,
    read: { type: "travel", joint },
    equals: {
      read: { type: "size", site: joint, of: end },
      times: end === "travel" ? 1 : -1,
    },
  };
}
