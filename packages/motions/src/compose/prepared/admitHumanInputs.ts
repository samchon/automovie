import { AutoMovieEngineCanonicalJson } from "@automovie/engine";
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
  const named: Map<string, IAutoMovieMotionHumanPreparedInput> = new Map();
  for (const before of earlier)
    for (const input of before.inputs)
      if (!named.has(input.name)) named.set(input.name, input);
  part.inputs.forEach(
    (input: IAutoMovieMotionHumanPreparedInput, j: number): void => {
      const other: IAutoMovieMotionHumanPreparedInput | undefined =
        named.get(input.name);
      if (other === undefined) named.set(input.name, input);
      else if (
        (other.delay ?? 0) !== (input.delay ?? 0) ||
        AutoMovieEngineCanonicalJson.canonicalize(other.target) !==
          AutoMovieEngineCanonicalJson.canonicalize(input.target)
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `${name}.inputs[${j}].name`,
          value: input.name,
          reason: `an earlier input of the motion named "${input.name}" reads another frame or delay`,
          fix: "name the second input apart",
        });
    },
  );
}
