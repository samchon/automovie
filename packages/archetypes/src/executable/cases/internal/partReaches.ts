import type { IArchetypePromise } from "../IArchetypePromise";

/**
 * One side of a part's box lies at this coordinate of the model's space. It
 * reads the drawn part, so a joint that carries nothing fails it.
 *
 * @param part The part's id.
 * @param axis The model axis it is read along.
 * @param side The side of its box.
 * @param at The coordinate, metres.
 * @param within Largest allowed distance from it, metres.
 */
export function partReaches(
  part: string,
  axis: "x" | "y" | "z",
  side: "min" | "center" | "max",
  at: number,
  within: number = 1e-9,
): IArchetypePromise {
  return {
    name: `the ${part} has its ${side} at ${axis} = ${at}`,
    read: {
      type: "distance",
      from: { at: {} },
      to: { parts: [part], align: { [axis]: side } },
      along: axis,
    },
    equals: at,
    within,
  };
}
