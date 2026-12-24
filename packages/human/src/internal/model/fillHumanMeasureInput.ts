import type { IAutoMovieHumanParameters } from "@automovie/interface";

import type { humanMeasureInput } from "./humanMeasureInput";

/** The same request with the measures of the admitted person where the author stated none. */
export function fillHumanMeasureInput<Input extends Extract<ReturnType<typeof humanMeasureInput>, { type: "headRadius" | "pair" }>>(
  input: Input,
  { head, extremities }: Pick<IAutoMovieHumanParameters, "head" | "extremities">,
): Input {
  if (input.type === "headRadius") return { ...input, circumference: input.circumference ?? head.circumference };
  const name: "handBreadth" | "footBreadth" | "footLength" = input.name === "heel" ? "footLength" : input.name;
  const of = (side: "left" | "right"): number | undefined =>
    input[side] ?? (name === "handBreadth" ? extremities?.hands?.[side][name] : extremities?.feet?.[side][name]);
  return { ...input, left: of("left"), right: of("right") };
}
