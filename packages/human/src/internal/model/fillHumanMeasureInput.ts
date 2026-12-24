import type { IAutoMovieHumanParameters } from "@automovie/interface";

import { HUMAN_MEASURES } from "./HUMAN_MEASURES";
import type { humanMeasureInput } from "./humanMeasureInput";
import { humanPairMeasure } from "./humanPairMeasure";

/** The same request with the measures of the admitted person where the author stated none. */
export function fillHumanMeasureInput<Input extends Extract<ReturnType<typeof humanMeasureInput>, { type: "head" | "pair" }>>(
  input: Input,
  { head, extremities }: Pick<IAutoMovieHumanParameters, "head" | "extremities">,
): Input {
  if (input.type === "head")
    return { ...input, value: input.value ?? head[HUMAN_MEASURES[input.name].field] };
  return {
    ...input,
    left: input.left ?? humanPairMeasure(extremities, HUMAN_MEASURES[input.name], "left"),
    right: input.right ?? humanPairMeasure(extremities, HUMAN_MEASURES[input.name], "right"),
  };
}
