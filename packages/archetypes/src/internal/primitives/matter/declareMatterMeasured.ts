import type { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

/** Matter of one solid with a measured mass in kilograms. */
export function declareMatterMeasured(input: AutoMovieArchetypeMatter.IMeasuredInput): AutoMovieArchetypeMatter.Matter {
  const { kg, ...matter } = input;
  return {
    ...matter,
    weight: { type: "measured" as const, kg },
  };
}
