import type {
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Refuse a part that names an earlier part's input for another frame.
 */
export function admitHumanInputs(
  name: string,
  part: IAutoMovieMotionHumanPreparedPart,
  earlier: readonly IAutoMovieMotionHumanPreparedPart[],
): void {
  const read: readonly IAutoMovieMotionHumanPreparedInput[] = earlier.flatMap(
    (
      before: IAutoMovieMotionHumanPreparedPart,
    ): readonly IAutoMovieMotionHumanPreparedInput[] => before.inputs,
  );
  part.inputs.forEach(
    (input: IAutoMovieMotionHumanPreparedInput, j: number): void => {
      const other: IAutoMovieMotionHumanPreparedInput | undefined = read.find(
        (before: IAutoMovieMotionHumanPreparedInput): boolean =>
          before.name === input.name &&
          JSON.stringify(before) !== JSON.stringify(input),
      );
      if (other !== undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `${name}.inputs[${j}].name`,
          value: input.name,
          reason: `an earlier input of the motion named "${input.name}" reads another frame`,
          fix: "name the second input apart",
        });
    },
  );
}
