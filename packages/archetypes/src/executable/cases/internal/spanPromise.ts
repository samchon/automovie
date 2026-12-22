import type { IArchetypePromise } from "../IArchetypePromise";

/** The model, or some of its parts, spans one of its dimensions along an axis. */
export function spanPromise(
  along: "x" | "y" | "z",
  dimension: string,
  parts?: readonly string[],
): IArchetypePromise {
  return {
    name: `${parts?.join(" and ") ?? "the model"} spans ${dimension} along ${along}`,
    read: { type: "extent", along, parts },
    equals: { read: { type: "dimension", id: dimension } },
    within: 1e-9,
  };
}
